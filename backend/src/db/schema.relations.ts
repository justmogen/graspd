import { relations } from 'drizzle-orm';
import {
  curriculumSubjects,
  curriculumTopics,
  curriculumDocuments,
  curriculumChunks,
  syntheticQaPairs,
  payments,
  subscriptions,
} from './schema.ts';
import { studentProfiles } from './student-profile.schema.ts';
import { conversations } from './conversations.schema.ts';
import { conversationMessages } from './conversation.schema.ts';

export const curriculumSubjectsRelations = relations(curriculumSubjects, ({ many }) => ({
  topics: many(curriculumTopics),
  documents: many(curriculumDocuments),
  chunks: many(curriculumChunks),
  qaPairs: many(syntheticQaPairs),
  conversations: many(conversations),
}));

export const curriculumTopicsRelations = relations(curriculumTopics, ({ one, many }) => ({
  subject: one(curriculumSubjects, {
    fields: [curriculumTopics.subjectId],
    references: [curriculumSubjects.id],
  }),
  documents: many(curriculumDocuments),
  chunks: many(curriculumChunks),
  qaPairs: many(syntheticQaPairs),
  conversations: many(conversations),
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

export const studentProfilesRelations = relations(studentProfiles, ({ many }) => ({
  conversations: many(conversations),
  payments: many(payments),
  subscriptions: many(subscriptions),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  studentProfile: one(studentProfiles, {
    fields: [conversations.userId],
    references: [studentProfiles.userId],
  }),
  subject: one(curriculumSubjects, {
    fields: [conversations.subjectId],
    references: [curriculumSubjects.id],
  }),
  topic: one(curriculumTopics, {
    fields: [conversations.topicId],
    references: [curriculumTopics.id],
  }),
  messages: many(conversationMessages),
}));

export const conversationMessagesRelations = relations(conversationMessages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationMessages.conversationId],
    references: [conversations.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  studentProfile: one(studentProfiles, {
    fields: [payments.userId],
    references: [studentProfiles.userId],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  studentProfile: one(studentProfiles, {
    fields: [subscriptions.userId],
    references: [studentProfiles.userId],
  }),
}));
