import { describe, it, expect } from 'vitest';
import {
  calculateCognitiveDistribution,
  generateExamPaperFromBlueprint,
  generateShuffledPaperSet,
  INITIAL_QUESTION_BANK,
  serializeAnswerKeyCsv,
  validateExamBlueprint,
} from '../question-bank';
import { repository } from '@/lib/database/repository';

describe('CBSE Question Bank & Auto Exam Blueprint Generator', () => {
  it('calculates cognitive weightage distribution per Bloom taxonomy guidelines', () => {
    const distribution = calculateCognitiveDistribution(INITIAL_QUESTION_BANK);

    // Total marks = 1 + 1 + 2 + 3 + 5 + 4 = 16 marks
    const totalMarks = Object.values(distribution).reduce((acc, curr) => acc + curr.marks, 0);
    expect(totalMarks).toBe(16);

    expect(distribution.REMEMBERING.marks).toBe(1);
    expect(distribution.UNDERSTANDING.marks).toBe(1);
    expect(distribution.APPLYING.marks).toBe(5); // 2 + 3 = 5
    expect(distribution.ANALYZING_EVALUATING.marks).toBe(9); // 5 + 4 = 9

    // Check percentages sum up to approx 100%
    const totalPercentage = Object.values(distribution).reduce((acc, curr) => acc + curr.percentage, 0);
    expect(totalPercentage).toBeGreaterThanOrEqual(98);
    expect(totalPercentage).toBeLessThanOrEqual(102);
  });

  it('generates standardized CBSE examination paper layout with all 5 sections', () => {
    const paper = generateExamPaperFromBlueprint(
      INITIAL_QUESTION_BANK,
      '041',
      12,
      'Class 12 Pre-Board Mathematics Exam'
    );

    expect(paper.sections.length).toBe(5);
    expect(paper.sections[0].sectionName).toContain('Section A');
    expect(paper.sections[1].sectionName).toContain('Section B');
    expect(paper.sections[2].sectionName).toContain('Section C');
    expect(paper.sections[3].sectionName).toContain('Section D');
    expect(paper.sections[4].sectionName).toContain('Section E');

    expect(paper.generalInstructions.length).toBeGreaterThan(0);
    expect(paper.maxMarks).toBe(16);
    expect(paper.durationMinutes).toBe(180);
  });

  it('reconciles CBSE blueprint difficulty & chapter percentages accurately', () => {
    const valid = validateExamBlueprint({
      easyPct: 30,
      mediumPct: 50,
      hardPct: 20,
      chapters: [
        { chapter: 'Calculus', pct: 60 },
        { chapter: 'Algebra & Matrices', pct: 40 },
      ],
    });
    expect(valid.reconciled).toBe(true);
    expect(valid.issues).toHaveLength(0);

    const invalid = validateExamBlueprint({
      easyPct: 30,
      mediumPct: 40,
      hardPct: 20,
      chapters: [{ chapter: 'Calculus', pct: 80 }],
    });
    expect(invalid.reconciled).toBe(false);
    expect(invalid.issues.length).toBe(2);
  });

  it('generates deterministic Set A/B/C variants and marking scheme answer key CSV', () => {
    const basePaper = generateExamPaperFromBlueprint(INITIAL_QUESTION_BANK, '041', 12);
    const setA = generateShuffledPaperSet(basePaper, 'A');
    const setB = generateShuffledPaperSet(basePaper, 'B');

    expect(setA.securityDigest).toContain('SETA');
    expect(setB.securityDigest).toContain('SETB');
    // Section A has 2 questions, Set B rotates their order
    expect(setB.sections[0].questions[0].id).not.toBe(setA.sections[0].questions[0].id);

    const csv = serializeAnswerKeyCsv(setB, 'B');
    expect(csv).toContain('Set,Section,Q.No,Chapter,Type,Marks,Marking Scheme');
    expect(csv).toContain('B,"Section A');
  });

  it('persists new bank questions across teacher and admin desks per tenant', async () => {
    const tenantId = `tenant-qbank-${Date.now()}`;
    const { created, questions } = await repository.addBankQuestion(tenantId, {
      chapter: 'Vector Algebra',
      questionType: 'SA',
      cognitiveLevel: 'APPLYING',
      questionText: 'Find unit vector along a + b',
      answerScheme: 'Compute sum, divide by magnitude (3 marks)',
      marks: 3,
    });

    expect(questions.some((q) => q.id === created.id && q.chapter === 'Vector Algebra')).toBe(true);
    const otherTenantBank = await repository.getQuestionBank(`other-${tenantId}`);
    expect(otherTenantBank.some((q) => q.id === created.id)).toBe(false);
  });
});
