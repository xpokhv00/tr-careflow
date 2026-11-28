import type { Technika } from '../../../../api/codebooks';
import { useUpdateKurz } from '../../../../api/kurz';
import type { Kurz } from '../../../../api/kurz';
import { toUpdateKurzRequest } from '../../utils/kurzRequest';
import { KurzNoteModal } from './KurzNoteModal';

type KurzNoteModalContainerProps = {
  kurz: Kurz;
  techniky: Array<Technika>;
  onClose: () => void;
};

export const KurzNoteModalContainer: React.FC<KurzNoteModalContainerProps> = ({
  kurz,
  techniky,
  onClose,
}) => {
  const saveNote = useUpdateKurz(kurz.serieID);

  return (
    <KurzNoteModal
      kurz={kurz}
      isSaving={saveNote.isPending}
      hasError={saveNote.isError}
      onSave={(note) =>
        saveNote.mutate(toUpdateKurzRequest(kurz, { note }, techniky), {
          onSuccess: onClose,
        })
      }
      onClose={onClose}
    />
  );
};
