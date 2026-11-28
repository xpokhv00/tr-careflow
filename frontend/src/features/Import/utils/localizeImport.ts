import type {
  ImportDavkaStav,
  ImportDavkaTyp,
  ImportZaznam,
  ImportZpracovaniVysledek,
} from '../../../api/import';
import { tImport } from '../../../i18n/tFunctions';
import { getSerieNameFromCourseId } from './getSerieNameFromCourseId';
import { getImportPreview } from './importPreview';

export function localizeImportStav(
  stav: ImportZpracovaniVysledek['stav']
): string {
  switch (stav) {
    case 'Prijato':
      return tImport('StavPrijato');
    case 'Zpracovano':
      return tImport('StavZpracovano');
    case 'Duplicita':
      return tImport('StavDuplicita');
    case 'Zamitnuto':
      return tImport('StavZamitnuto');
    case 'Chyba':
      return tImport('StavChyba');
    case 'NotFound':
      return tImport('StavNotFound');
  }
}

export function localizeImportDavkaStav(stav: ImportDavkaStav): string {
  switch (stav) {
    case 'Prijato':
      return tImport('DavkaStavPrijato');
    case 'CastecneChyba':
      return tImport('DavkaStavCastecneChyba');
    case 'Chyba':
      return tImport('StavChyba');
  }
}

export function localizeImportDavkaTyp(typ: ImportDavkaTyp): string {
  switch (typ) {
    case 'API':
      return tImport('DavkaTypApi');
    case 'CSV':
      return tImport('DavkaTypCsv');
  }
}

export function localizeImportPreview(
  zaznam: Pick<
    ImportZaznam,
    'courseId' | 'pacientExistuje' | 'serieExistuje' | 'kurzExistuje'
  >
): string {
  const serie = getSerieNameFromCourseId(zaznam.courseId);
  switch (getImportPreview(zaznam)) {
    case 'newPacient':
      return tImport('PreviewNewPacient', { serie });
    case 'newSerie':
      return tImport('PreviewNewSerie', { serie });
    case 'newKurz':
      return tImport('PreviewNewKurz', { serie, kurz: zaznam.courseId });
    case 'existingSerie':
      return tImport('PreviewExistingSerie', { serie });
  }
}
