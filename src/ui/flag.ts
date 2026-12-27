// ?ui=test: the new "Lantern & Leaf" UI (QA UI_PLAN, direction A art-first, Director-approved 2026-12-27). Default unchanged. Built in phases: battle alignment first, then tokens and kit, HUD, Beast view, menu rail.
import { TEST_TOOLS } from '../test_tools';
export const UI_TEST: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('ui') !== 'old';   // DEFAULT ON in the test build (Director: apply to all testers); ?ui=old = the old UI. Later phases stay behind their own flag until the Director has seen them
