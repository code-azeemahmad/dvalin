import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ExperimentDetail } from '@/features/experiments/components/ExperimentDetail';
import { ExperimentRegistry } from '@/features/experiments/services/ExperimentRegistry';
import { ExperimentProgressService } from '@/features/experiments/services/ExperimentProgressService';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('says which step the visible output came from after moving on', () => {
  const experiment = ExperimentRegistry.getInstance().getAllExperiments()[0];
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() => root.render(
    <ExperimentDetail
      experiment={experiment}
      activeStepIndex={1}
      stepResult={{
        stepId: experiment.steps[0].id, command: experiment.steps[0].command, isSimulation: false, passed: true, stdout: 'Current Shell PID: 7', stderr: '',
        exitCode: 0, durationMs: 5, validationMessage: 'ok',
      }}
      isExecuting={false}
      progress={ExperimentProgressService.getInstance().getProgress(experiment.id)}
      onBack={vi.fn()} onSelectStep={vi.fn()} onRunStep={vi.fn()} onReset={vi.fn()} onAnswerQuestion={vi.fn()}
    />
  ));
  expect(container.textContent).toContain('Validation (Step 1)');
  act(() => root.unmount());
});
