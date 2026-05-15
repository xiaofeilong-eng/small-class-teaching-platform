export interface KpLesson {
  name: string;
  difficulty: string;
  points: KpPoint[];
}

export interface KpUnit {
  name: string;
  lessons: KpLesson[];
}

export interface KpPoint {
  name: string;
  difficulty: string;
}

export interface GradeData {
  subjectId: number;
  gradeId: number;
  edition: string;
  units: KpUnit[];
}
