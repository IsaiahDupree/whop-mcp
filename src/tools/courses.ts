/**
 * Whop Courses Tools
 * Course CRUD + chapters + lessons + student tracking
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopCourse, WhopCourseChapter, WhopCourseLesson } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListCoursesSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetCourseSchema = z.object({
  course_id: z.string().describe("Course ID"),
});

export const CreateCourseSchema = z.object({
  name: z.string().describe("Course name"),
  product_id: z.string().describe("Product ID this course belongs to"),
  description: z.string().optional().describe("Course description"),
  image_url: z.string().optional().describe("Course cover image URL"),
});

export const UpdateCourseSchema = z.object({
  course_id: z.string().describe("Course ID"),
  name: z.string().optional().describe("Course name"),
  description: z.string().optional().describe("Course description"),
  image_url: z.string().optional().describe("Course cover image URL"),
});

export const DeleteCourseSchema = z.object({
  course_id: z.string().describe("Course ID"),
});

// Chapters
export const ListCourseChaptersSchema = z.object({
  course_id: z.string().describe("Course ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetCourseChapterSchema = z.object({
  chapter_id: z.string().describe("Chapter ID"),
});

export const CreateCourseChapterSchema = z.object({
  course_id: z.string().describe("Course ID"),
  name: z.string().describe("Chapter name"),
  order: z.number().optional().describe("Display order (integer)"),
});

export const UpdateCourseChapterSchema = z.object({
  chapter_id: z.string().describe("Chapter ID"),
  name: z.string().optional().describe("Chapter name"),
  order: z.number().optional().describe("Display order"),
});

export const DeleteCourseChapterSchema = z.object({
  chapter_id: z.string().describe("Chapter ID"),
});

// Lessons
export const ListCourseLessonsSchema = z.object({
  course_id: z.string().optional().describe("Filter by course ID"),
  chapter_id: z.string().optional().describe("Filter by chapter ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetCourseLessonSchema = z.object({
  lesson_id: z.string().describe("Lesson ID"),
});

export const CreateCourseLessonSchema = z.object({
  chapter_id: z.string().describe("Chapter ID"),
  course_id: z.string().describe("Course ID"),
  name: z.string().describe("Lesson name"),
  content: z.string().optional().describe("Lesson content (Markdown)"),
  video_url: z.string().optional().describe("Lesson video URL"),
  order: z.number().optional().describe("Display order"),
  has_assessment: z.boolean().optional().describe("Whether lesson has a quiz/assessment"),
});

export const UpdateCourseLessonSchema = z.object({
  lesson_id: z.string().describe("Lesson ID"),
  name: z.string().optional().describe("Lesson name"),
  content: z.string().optional().describe("Lesson content (Markdown)"),
  video_url: z.string().optional().describe("Lesson video URL"),
  order: z.number().optional().describe("Display order"),
  has_assessment: z.boolean().optional().describe("Whether lesson has a quiz/assessment"),
});

export const DeleteCourseLessonSchema = z.object({
  lesson_id: z.string().describe("Lesson ID"),
});

export const ListCourseStudentsSchema = z.object({
  course_id: z.string().describe("Course ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listCourses(
  client: WhopClient,
  input: z.infer<typeof ListCoursesSchema>
) {
  return client.get<{ data: WhopCourse[] }>("/courses", {
    product_id: input.product_id,
    page: input.page,
    per: input.per,
  });
}

export async function getCourse(
  client: WhopClient,
  input: z.infer<typeof GetCourseSchema>
) {
  return client.get<WhopCourse>(`/courses/${input.course_id}`);
}

export async function createCourse(
  client: WhopClient,
  input: z.infer<typeof CreateCourseSchema>
) {
  return client.post<WhopCourse>("/courses", input);
}

export async function updateCourse(
  client: WhopClient,
  input: z.infer<typeof UpdateCourseSchema>
) {
  const { course_id, ...body } = input;
  return client.patch<WhopCourse>(`/courses/${course_id}`, body);
}

export async function deleteCourse(
  client: WhopClient,
  input: z.infer<typeof DeleteCourseSchema>
) {
  return client.delete<{ success: boolean }>(`/courses/${input.course_id}`);
}

// Chapters
export async function listCourseChapters(
  client: WhopClient,
  input: z.infer<typeof ListCourseChaptersSchema>
) {
  return client.get<{ data: WhopCourseChapter[] }>("/course_chapters", {
    course_id: input.course_id,
    page: input.page,
    per: input.per,
  });
}

export async function getCourseChapter(
  client: WhopClient,
  input: z.infer<typeof GetCourseChapterSchema>
) {
  return client.get<WhopCourseChapter>(`/course_chapters/${input.chapter_id}`);
}

export async function createCourseChapter(
  client: WhopClient,
  input: z.infer<typeof CreateCourseChapterSchema>
) {
  return client.post<WhopCourseChapter>("/course_chapters", input);
}

export async function updateCourseChapter(
  client: WhopClient,
  input: z.infer<typeof UpdateCourseChapterSchema>
) {
  const { chapter_id, ...body } = input;
  return client.patch<WhopCourseChapter>(`/course_chapters/${chapter_id}`, body);
}

export async function deleteCourseChapter(
  client: WhopClient,
  input: z.infer<typeof DeleteCourseChapterSchema>
) {
  return client.delete<{ success: boolean }>(`/course_chapters/${input.chapter_id}`);
}

// Lessons
export async function listCourseLessons(
  client: WhopClient,
  input: z.infer<typeof ListCourseLessonsSchema>
) {
  return client.get<{ data: WhopCourseLesson[] }>("/course_lessons", {
    course_id: input.course_id,
    chapter_id: input.chapter_id,
    page: input.page,
    per: input.per,
  });
}

export async function getCourseLesson(
  client: WhopClient,
  input: z.infer<typeof GetCourseLessonSchema>
) {
  return client.get<WhopCourseLesson>(`/course_lessons/${input.lesson_id}`);
}

export async function createCourseLesson(
  client: WhopClient,
  input: z.infer<typeof CreateCourseLessonSchema>
) {
  return client.post<WhopCourseLesson>("/course_lessons", input);
}

export async function updateCourseLesson(
  client: WhopClient,
  input: z.infer<typeof UpdateCourseLessonSchema>
) {
  const { lesson_id, ...body } = input;
  return client.patch<WhopCourseLesson>(`/course_lessons/${lesson_id}`, body);
}

export async function deleteCourseLesson(
  client: WhopClient,
  input: z.infer<typeof DeleteCourseLessonSchema>
) {
  return client.delete<{ success: boolean }>(`/course_lessons/${input.lesson_id}`);
}

export async function listCourseStudents(
  client: WhopClient,
  input: z.infer<typeof ListCourseStudentsSchema>
) {
  return client.get<{ data: unknown[] }>("/course_students", {
    course_id: input.course_id,
    page: input.page,
    per: input.per,
  });
}
