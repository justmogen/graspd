import { relations } from 'drizzle-orm';
import {
  curriculumSubjects,
  curriculumTopics,
  curriculumTopicSubtopics,
  curriculumDocuments,
  curriculumChunks,
  syntheticQaPairs,
} from './schema.ts';

export const curriculumSubjectsRelations = relations(curriculumSubjects, ({ many }) => ({
  topics: many(curriculumTopics),
  documents: many(curriculumDocuments),
  chunks: many(curriculumChunks),
  qaPairs: many(syntheticQaPairs),
}));

export const curriculumTopicsRelations = relations(curriculumTopics, ({ one, many }) => ({
  subject: one(curriculumSubjects, {
    fields: [curriculumTopics.subjectId],
    references: [curriculumSubjects.id],
  }),
  subtopics: many(curriculumTopicSubtopics),
  documents: many(curriculumDocuments),
  chunks: many(curriculumChunks),
  qaPairs: many(syntheticQaPairs),
}));

export const curriculumTopicSubtopicsRelations = relations(curriculumTopicSubtopics, ({ one }) => ({
  topic: one(curriculumTopics, {
    fields: [curriculumTopicSubtopics.topicId],
    references: [curriculumTopics.id],
  }),
}));

export const curriculumDocumentsRelations = relations(curriculumDocuments, ({ one, many }) => ({
  subject: one(curriculumSubjects, {
    fields: [curriculumDocuments.subjectId],
    references: [curriculumSubjects.id],
  }),
  topic: one(curriculumTopics, {
    fields: [curriculumDocuments.topicId],
    references: [curriculumTopics.id],
  }),
  chunks: many(curriculumChunks),
}));

export const curriculumChunksRelations = relations(curriculumChunks, ({ one, many }) => ({
  document: one(curriculumDocuments, {
    fields: [curriculumChunks.documentId],
    references: [curriculumDocuments.id],
  }),
  subject: one(curriculumSubjects, {
    fields: [curriculumChunks.subjectId],
    references: [curriculumSubjects.id],
  }),
  topic: one(curriculumTopics, {
    fields: [curriculumChunks.topicId],
    references: [curriculumTopics.id],
  }),
  qaPairs: many(syntheticQaPairs),
}));

export const syntheticQaPairsRelations = relations(syntheticQaPairs, ({ one }) => ({
  chunk: one(curriculumChunks, {
    fields: [syntheticQaPairs.chunkId],
    references: [curriculumChunks.id],
  }),
  subject: one(curriculumSubjects, {
    fields: [syntheticQaPairs.subjectId],
    references: [curriculumSubjects.id],
  }),
  topic: one(curriculumTopics, {
    fields: [syntheticQaPairs.topicId],
    references: [curriculumTopics.id],
  }),
}));
