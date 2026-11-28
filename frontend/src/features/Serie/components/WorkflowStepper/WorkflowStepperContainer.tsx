import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useState } from 'react';
import { getApiErrorMessages } from '../../../../api/apiError';
import { usePacientEditLock } from '../../../../api/pacientEditLock';
import { useRecordSerieStage } from '../../../../api/serie';
import type { SerieDetail, SerieWorkflowStage } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { SPACE } from '../../../../shared/utils/space';
import { useAuth } from '../../../Auth/AuthProvider';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';
import { getRecordableStages } from '../../utils/workflowSteps';
import { PlanovaniModal } from './PlanovaniModal';
import { WorkflowStepper } from './WorkflowStepper';

type PlanovaniDraft = {
  plannedAt: string | undefined;
  isPlannedAlready: boolean;
};

type WorkflowStepperContainerProps = {
  serie: SerieDetail;
  onRefresh: () => Promise<SerieDetail | undefined>;
};

export const WorkflowStepperContainer: React.FC<
  WorkflowStepperContainerProps
> = ({ serie, onRefresh }) => {
  const { t } = useSerieTranslation();
  const { user } = useAuth();
  const [planovaniDraft, setPlanovaniDraft] = useState<PlanovaniDraft>();
  const editLock = usePacientEditLock();
  const recordStage = useRecordSerieStage();
  const { serieID: serieId, workflow } = serie;

  const closePlanovani = (): void => {
    setPlanovaniDraft(undefined);
    void editLock.release();
  };

  const handleRecord = async (stage: SerieWorkflowStage): Promise<void> => {
    recordStage.reset();
    const isLocked = await editLock.acquire(serie.pacientID, {
      onLost: () => setPlanovaniDraft(undefined),
    });
    if (!isLocked) {
      return;
    }
    if (stage !== 'Planovani') {
      recordStage.mutate(
        { serieId, stage, request: {} },
        { onSettled: () => void editLock.release() }
      );
      return;
    }
    const refreshed = await onRefresh();
    if (!refreshed) {
      void editLock.release();
      return;
    }
    const { done, datumCas } = refreshed.workflow.step5Planovani;
    setPlanovaniDraft({ plannedAt: datumCas, isPlannedAlready: done });
  };

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      {editLock.failure && (
        <PacientEditLockNotification failure={editLock.failure} />
      )}
      {recordStage.isError && !planovaniDraft && !editLock.failure && (
        <ErrorNotification
          title={t('RecordStageFailed')}
          messages={getApiErrorMessages(recordStage.error)}
        />
      )}
      <WorkflowStepper
        workflow={workflow}
        recordableStages={getRecordableStages(serie, user?.role)}
        isRecordingDisabled={
          editLock.isAcquiring || editLock.isHeld || recordStage.isPending
        }
        onRecord={(stage) => void handleRecord(stage)}
      />
      {planovaniDraft && (
        <PlanovaniModal
          serieName={serie.name}
          heading={
            planovaniDraft.isPlannedAlready
              ? t('RecordPlanovaniAgain')
              : t('RecordPlanovani')
          }
          plannedAt={planovaniDraft.plannedAt}
          isSaving={recordStage.isPending}
          errorMessages={
            recordStage.isError
              ? getApiErrorMessages(recordStage.error)
              : undefined
          }
          onSubmit={(plannedAt) =>
            recordStage.mutate(
              { serieId, stage: 'Planovani', request: { plannedAt } },
              { onSuccess: closePlanovani }
            )
          }
          onClose={() => {
            recordStage.reset();
            closePlanovani();
          }}
        />
      )}
    </FlexBox>
  );
};
