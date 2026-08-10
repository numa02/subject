import type { ISODate, Period } from "./entities";

// design.md 3.1節: 画面遷移state用の型。AppState(永続化対象)には含めない。
// 状態そのもの(useState/navigateTo)はApp.tsxが保持する。型だけここに置くのは、
// features/layout/配下のNav等がApp.tsxへ逆依存せずに同じ型を参照できるようにするため
export type ScreenId =
  | "weeklyTimetable"
  | "timetableMaster"
  | "classManagement"
  | "studentRoster"
  | "lessonLog"
  | "studentMemoList"
  | "commentGeneration"
  | "settings"
  | "backup";

// 画面ごとに渡しうる初期選択state。ScreenParams[S]をnavigateTo内で使うため、
// 全ScreenIdをキーとして持たせる(値を渡さない画面はundefined)
export interface ScreenParams {
  weeklyTimetable?: undefined;
  timetableMaster?: undefined;
  classManagement?: undefined;
  studentRoster?: undefined;
  lessonLog?: { date: ISODate; period: Period };
  studentMemoList?: { classGroupId: string; studentId: string };
  commentGeneration?: undefined;
  settings?: undefined;
  backup?: undefined;
}
