/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as actions_getUserId from "../actions/getUserId.js";
import type * as attachments from "../attachments.js";
import type * as boards from "../boards.js";
import type * as boardsearch from "../boardsearch.js";
import type * as boardsettings from "../boardsettings.js";
import type * as cards from "../cards.js";
import type * as checklist from "../checklist.js";
import type * as checklistItems from "../checklistItems.js";
import type * as collaborations from "../collaborations.js";
import type * as columns from "../columns.js";
import type * as comments from "../comments.js";
import type * as cursors from "../cursors.js";
import type * as duedates from "../duedates.js";
import type * as emails from "../emails.js";
import type * as files from "../files.js";
import type * as labels from "../labels.js";
import type * as templates from "../templates.js";
import type * as users from "../users.js";
import type * as utils_auth from "../utils/auth.js";
import type * as utils_utils from "../utils/utils.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "actions/getUserId": typeof actions_getUserId;
  attachments: typeof attachments;
  boards: typeof boards;
  boardsearch: typeof boardsearch;
  boardsettings: typeof boardsettings;
  cards: typeof cards;
  checklist: typeof checklist;
  checklistItems: typeof checklistItems;
  collaborations: typeof collaborations;
  columns: typeof columns;
  comments: typeof comments;
  cursors: typeof cursors;
  duedates: typeof duedates;
  emails: typeof emails;
  files: typeof files;
  labels: typeof labels;
  templates: typeof templates;
  users: typeof users;
  "utils/auth": typeof utils_auth;
  "utils/utils": typeof utils_utils;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
