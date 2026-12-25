import { describe, it, expect, vi, afterEach } from 'vitest';
import { EmulatorManager } from '../../src/features/emulator/EmulatorManager';
import { CommandTimeoutError } from '../../src/features/emulator/serial/GuestCommandRunner';
import { ExperimentRunner } from '../../src/features/experiments/services/ExperimentRunner';
import { ExperimentRegistry } from '../../src/features/experiments/services/ExperimentRegistry';

describe('ExperimentRunner Engine', () => {
  const runner = ExperimentRunner.getInstance();
  const registry = ExperimentRegistry.getInstance();

  it('maintains a strict singleton instance', () => {
    const r1 = ExperimentRunner.getInstance();
    const r2 = ExperimentRunner.getInstance();
    expect(r1).toBe(r2);
  });

  it('rejects guest command execution when emulator is inactive', async () => {
    const exp = registry.getExperimentById('exp-proc-01')!;
    const result = await runner.executeStep(exp, 0);

    expect(result.passed).toBe(false);
    expect(result.stderr).toContain('Emulator is not running');
    expect(result.exitCode).toBe(1);
  });

  it('executes simulation steps for educational simulation experiments', async () => {
    // Create educational simulation experiment definition
    const simExp = {
      ...registry.getExperimentById('exp-proc-01')!,
      id: 'exp-sim-test',
      executionMode: 'educational-simulation' as const,
      steps: [
        {
          id: 'sim_step_1',
          title: 'Simulation Step 1',
          instruction: 'Run model',
          explanation: 'Model evaluation',
          command: 'echo Sim',
          expectedObservation: 'Sim',
          simulationModel: 'Simulated Output for Testing',
        },
      ],
    };

    const result = await runner.executeStep(simExp, 0);
    expect(result.passed).toBe(true);
    expect(result.isSimulation).toBe(true);
    expect(result.stdout).toContain('Simulated Output for Testing');
  });

  it('validates step output rules correctly', () => {
    const validator = (runner as any).validateStepOutput.bind(runner);

    // Contains rule
    const ruleContains = { id: 's1', validationRule: { type: 'contains', value: 'MemFree' } };
    expect(validator(ruleContains, 'MemTotal: 128MB\nMemFree: 85MB', 0).passed).toBe(true);
    expect(validator(ruleContains, 'MemTotal: 128MB', 0).passed).toBe(false);

    // ExitCode rule
    const ruleExit = { id: 's2', validationRule: { type: 'exitCode', value: 0 } };
    expect(validator(ruleExit, '', 0).passed).toBe(true);
    expect(validator(ruleExit, '', 1).passed).toBe(false);

    // Regex rule
    const ruleRegex = { id: 's3', validationRule: { type: 'regex', value: '^Linux.*6\\.\\d+' } };
    expect(validator(ruleRegex, 'Linux box 6.18.35', 0).passed).toBe(true);
    expect(validator(ruleRegex, 'Darwin Kernel 23.0', 0).passed).toBe(false);
  });

  describe('with a running guest', () => {
    const manager = EmulatorManager.getInstance();
    const experiment = registry.getExperimentById('exp-proc-01')!;
    afterEach(() => vi.restoreAllMocks());

    it('reports the real output and exit code of the guest command', async () => {
      vi.spyOn(manager, 'getStatus').mockReturnValue('running');
      const run = vi.spyOn(manager, 'runGuestCommand').mockResolvedValue({ output: 'Current Shell PID: 412\n', exitCode: 0 });

      const result = await runner.executeStep(experiment, 0);

      expect(run.mock.calls[0][0]).toContain('cd "/tmp/webos-experiments/exp_proc_01"');
      expect(result).toMatchObject({ stdout: 'Current Shell PID: 412', exitCode: 0, passed: true, isSimulation: false });
    });

    it('reports a timeout as a failed step', async () => {
      vi.spyOn(manager, 'getStatus').mockReturnValue('running');
      vi.spyOn(manager, 'runGuestCommand').mockRejectedValue(new CommandTimeoutError(10_000));
      await expect(runner.executeStep(experiment, 0)).resolves.toMatchObject({ passed: false, exitCode: 124 });
    });

    it('never sends a blocked command to the guest', async () => {
      vi.spyOn(manager, 'getStatus').mockReturnValue('running');
      const run = vi.spyOn(manager, 'runGuestCommand');
      const step = { ...experiment.steps[0], command: 'rm -rf /' };
      const result = await runner.executeStep({ ...experiment, steps: [step] }, 0);
      expect(result.passed).toBe(false);
      expect(run).not.toHaveBeenCalled();
    });
  });

  it('has no step that relies on a variable set by an earlier step', () => {
    for (const experiment of registry.getAllExperiments()) {
      for (const step of experiment.steps) {
        if (/\$PID\b/.test(step.command)) expect(step.command, step.id).toContain('PID=$!');
        if (/\$CHILD_PID\b/.test(step.command)) expect(step.command, step.id).toContain('CHILD_PID=$!');
      }
    }
  });
});
