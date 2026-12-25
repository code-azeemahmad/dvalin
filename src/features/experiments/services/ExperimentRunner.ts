import {
  ExperimentDefinition,
  ExperimentStep,
  StepExecutionResult,
} from '../types/ExperimentTypes';
import { ExperimentSafety } from './ExperimentSafety';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { CommandTimeoutError } from '@/features/emulator/serial/GuestCommandRunner';

/** The code the Unix `timeout` command uses. */
const TIMEOUT_EXIT_CODE = 124;

/**
 * Runner service coordinating execution of experiment steps against the live Linux guest
 * or educational simulation models.
 */
export class ExperimentRunner {
  private static instance: ExperimentRunner | null = null;
  private isRunning: boolean = false;

  private constructor() {}

  public static getInstance(): ExperimentRunner {
    if (!ExperimentRunner.instance) {
      ExperimentRunner.instance = new ExperimentRunner();
    }
    return ExperimentRunner.instance;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Executes a single experiment step.
   * If real-guest or hybrid, dispatches the wrapped command to the guest Linux VM.
   * If educational-simulation, evaluates educational models.
   */
  public async executeStep(
    experiment: ExperimentDefinition,
    stepIndex: number,
    timeoutMs: number = 10000
  ): Promise<StepExecutionResult> {
    if (stepIndex < 0 || stepIndex >= experiment.steps.length) {
      throw new Error(`Invalid step index ${stepIndex} for experiment "${experiment.id}".`);
    }

    const step = experiment.steps[stepIndex];
    const startTime = Date.now();

    // Check simulation mode
    if (experiment.executionMode === 'educational-simulation') {
      return this.executeSimulationStep(step, startTime);
    }

    const manager = EmulatorManager.getInstance();
    if (manager.getStatus() !== 'running') {
      return {
        stepId: step.id,
        command: step.command,
        stdout: '',
        stderr: 'Emulator is not running. Please start the virtual machine to execute guest experiments.',
        exitCode: 1,
        durationMs: Date.now() - startTime,
        passed: false,
        validationMessage: 'Virtual machine is not in running state.',
        isSimulation: false,
      };
    }

    this.isRunning = true;
    try {
      const safety = ExperimentSafety.validateCommand(step.command);
      if (!safety.isSafe) throw new Error(safety.reason);

      const { output, exitCode } = await manager.runGuestCommand(
        ExperimentSafety.wrapCommandForExecution(step.command, experiment.id),
        timeoutMs
      );
      const result = {
        stdout: ExperimentSafety.sanitizeOutput(output),
        stderr: exitCode !== 0 ? `Process exited with code ${exitCode}` : '',
        exitCode,
      };
      const durationMs = Date.now() - startTime;

      // Validate output
      const validation = this.validateStepOutput(step, result.stdout, result.exitCode);

      return {
        stepId: step.id,
        command: step.command,
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        durationMs,
        passed: validation.passed,
        validationMessage: validation.message,
        isSimulation: false,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Execution error.';
      return {
        stepId: step.id,
        command: step.command,
        stdout: '',
        stderr: message,
        exitCode: err instanceof CommandTimeoutError ? TIMEOUT_EXIT_CODE : 1,
        durationMs: Date.now() - startTime,
        passed: false,
        validationMessage: `Execution failed: ${message}`,
        isSimulation: false,
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Executes the cleanup procedure for an experiment workspace.
   */
  public async executeCleanup(experiment: ExperimentDefinition): Promise<void> {
    const manager = EmulatorManager.getInstance();
    if (manager.getStatus() !== 'running') return;

    const cleanupCmd = ExperimentSafety.buildCleanupCommand(experiment.id, experiment.cleanupCommand);
    await manager.runGuestCommand(cleanupCmd);
  }

  private validateStepOutput(
    step: ExperimentStep,
    stdout: string,
    exitCode: number
  ): { passed: boolean; message: string } {
    if (!step.validationRule) {
      return { passed: exitCode === 0, message: exitCode === 0 ? 'Executed successfully.' : 'Non-zero exit code.' };
    }

    const { type, value, message } = step.validationRule;

    switch (type) {
      case 'exitCode': {
        const passed = exitCode === Number(value);
        return {
          passed,
          message: passed ? (message || `Exit code matched ${value}.`) : `Expected exit code ${value}, got ${exitCode}.`,
        };
      }
      case 'contains': {
        const passed = stdout.includes(String(value));
        return {
          passed,
          message: passed ? (message || `Found expected output: "${value}".`) : `Expected output to contain: "${value}".`,
        };
      }
      case 'not-contains': {
        const passed = !stdout.includes(String(value));
        return {
          passed,
          message: passed ? (message || `Successfully excluded: "${value}".`) : `Output unexpectedly contained: "${value}".`,
        };
      }
      case 'regex': {
        const regex = new RegExp(String(value));
        const passed = regex.test(stdout);
        return {
          passed,
          message: passed ? (message || `Pattern matched: ${value}`) : `Output failed to match pattern: ${value}`,
        };
      }
      default:
        return { passed: exitCode === 0, message: 'Step completed.' };
    }
  }

  private executeSimulationStep(step: ExperimentStep, startTime: number): StepExecutionResult {
    const simStdout = step.simulationModel || `[Educational Model] Simulated execution for: ${step.title}\nDemonstration output for concept evaluation.`;
    return {
      stepId: step.id,
      command: step.command,
      stdout: simStdout,
      stderr: '',
      exitCode: 0,
      durationMs: Date.now() - startTime,
      passed: true,
      validationMessage: 'Educational simulation validated.',
      isSimulation: true,
    };
  }
}
