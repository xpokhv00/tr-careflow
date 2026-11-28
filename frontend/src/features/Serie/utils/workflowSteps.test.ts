import { describe, expect, it } from 'vitest';
import { mockWorkflow } from '../../../test/mocks/serie';
import { getRecordableStages, getWorkflowSteps } from './workflowSteps';

describe('workflowSteps', () => {
  describe('getWorkflowSteps', () => {
    it('should list the four counted stages in the order of the work', () => {
      expect(
        getWorkflowSteps(mockWorkflow()).map(({ stage }) => stage)
      ).toEqual(['Stazeni', 'Zakresleni', 'Planovani', 'Zahajeni']);
    });

    it('should report nothing for stages that are not recorded', () => {
      expect(getWorkflowSteps(mockWorkflow())).toEqual([
        expect.objectContaining({
          isDone: false,
          isMissing: false,
          uzivatelFullName: undefined,
          dateTime: undefined,
          date: undefined,
        }),
        expect.objectContaining({ isDone: false, isMissing: false }),
        expect.objectContaining({ isDone: false, isMissing: false }),
        expect.objectContaining({ isDone: false, isMissing: false }),
      ]);
    });

    it('should take who downloaded the data and when', () => {
      const [stazeni] = getWorkflowSteps(
        mockWorkflow({
          step2Stazeni: {
            done: true,
            uzivatel: { uzivatelID: 3, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-03T08:15:00',
          },
        })
      );

      expect(stazeni).toEqual({
        stage: 'Stazeni',
        isDone: true,
        isMissing: false,
        uzivatelFullName: 'Novák Jan',
        dateTime: '2026-03-03T08:15:00',
        date: undefined,
      });
    });

    it('should take the doctor and the time of the contouring together with the date of the drawing', () => {
      const [, zakresleni] = getWorkflowSteps(
        mockWorkflow({
          step3Konturace: {
            done: true,
            uzivatel: {
              uzivatelID: 2,
              fullName: 'Dvořák Karel',
              role: 'Lekar',
            },
            datumCas: '2026-03-04T14:00:00',
          },
          step4Zakresleni: { done: true, datum: '2026-03-04' },
        })
      );

      expect(zakresleni).toEqual({
        stage: 'Zakresleni',
        isDone: true,
        isMissing: false,
        uzivatelFullName: 'Dvořák Karel',
        dateTime: '2026-03-04T14:00:00',
        date: '2026-03-04',
      });
    });

    it('should take who plans the series and for when', () => {
      const [, , planovani] = getWorkflowSteps(
        mockWorkflow({
          step5Planovani: {
            done: true,
            uzivatel: { uzivatelID: 3, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-10T07:00:00',
          },
        })
      );

      expect(planovani).toEqual({
        stage: 'Planovani',
        isDone: true,
        isMissing: false,
        uzivatelFullName: 'Novák Jan',
        dateTime: '2026-03-10T07:00:00',
        date: undefined,
      });
    });

    it('should take who recorded the treatment start and when, with its date', () => {
      const [, , , zahajeni] = getWorkflowSteps(
        mockWorkflow({
          stepZahajeni: {
            done: true,
            datum: '2026-03-20',
            uzivatel: {
              uzivatelID: 2,
              fullName: 'Dvořák Karel',
              role: 'Lekar',
            },
            datumCas: '2026-03-20T09:30:00',
          },
        })
      );

      expect(zahajeni).toEqual({
        stage: 'Zahajeni',
        isDone: true,
        isMissing: false,
        uzivatelFullName: 'Dvořák Karel',
        dateTime: '2026-03-20T09:30:00',
        date: '2026-03-20',
      });
    });

    it('should flag the drawing and the planning that the workflow warns about', () => {
      const [stazeni, zakresleni, planovani, zahajeni] = getWorkflowSteps(
        mockWorkflow({ zakresleniChybi: true, planovatChybi: true })
      );

      expect(stazeni?.isMissing).toBe(false);
      expect(zakresleni?.isMissing).toBe(true);
      expect(planovani?.isMissing).toBe(true);
      expect(zahajeni?.isMissing).toBe(false);
    });
  });

  describe('getRecordableStages', () => {
    it('should offer the download, the planning and the treatment start to a physicist', () => {
      expect(
        getRecordableStages(
          { archivovano: false, workflow: mockWorkflow() },
          'Fyzik'
        )
      ).toEqual(['Stazeni', 'Planovani', 'Zahajeni']);
    });

    it('should offer the drawing and the treatment start to a doctor', () => {
      expect(
        getRecordableStages(
          { archivovano: false, workflow: mockWorkflow() },
          'Lekar'
        )
      ).toEqual(['Zakresleni', 'Zahajeni']);
    });

    it('should offer only the treatment start to a user without a role', () => {
      expect(
        getRecordableStages(
          { archivovano: false, workflow: mockWorkflow() },
          undefined
        )
      ).toEqual(['Zahajeni']);
    });

    it('should keep offering the planning, which can be repeated, when every stage is done', () => {
      const workflow = mockWorkflow({
        step2Stazeni: { done: true },
        step4Zakresleni: { done: true },
        step5Planovani: { done: true },
        stepZahajeni: { done: true },
      });

      expect(
        getRecordableStages({ archivovano: false, workflow }, 'Fyzik')
      ).toEqual(['Planovani']);
      expect(
        getRecordableStages({ archivovano: false, workflow }, 'Lekar')
      ).toEqual([]);
    });

    it.each(['Fyzik', 'Lekar'] as const)(
      'should offer nothing to a %s for an archived series',
      (role) => {
        expect(
          getRecordableStages(
            { archivovano: true, workflow: mockWorkflow() },
            role
          )
        ).toEqual([]);
      }
    );
  });
});
