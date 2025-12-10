/**
 * registerActions - Register all action types with ActionRegistry
 * This should be called at game initialization
 */

import { ActionRegistry } from './core/ActionRegistry.js';

// Import test actions
import { TestTapAction } from './test/TestTapAction.js';
import { TestLongPressAction } from './test/TestLongPressAction.js';
import { TestSwipeAction } from './test/TestSwipeAction.js';
import { TestMovingTapAction } from './test/TestMovingTapAction.js';
import { TestMovingLongAction } from './test/TestMovingLongAction.js';
import { TestLongScrollAction } from './test/TestLongScrollAction.js';

/**
 * Register all actions with the ActionRegistry
 */
export function registerAllActions() {
    // Register test actions
    ActionRegistry.register('testTap', TestTapAction);
    ActionRegistry.register('testLongPress', TestLongPressAction);
    ActionRegistry.register('testSwipe', TestSwipeAction);
    ActionRegistry.register('testMovingTap', TestMovingTapAction);
    ActionRegistry.register('testMovingLong', TestMovingLongAction);
    ActionRegistry.register('testLongScroll', TestLongScrollAction);

    console.log('[ActionRegistry] Registered 6 test actions');
    console.log('[ActionRegistry] Available actions:', ActionRegistry.getActionTypes());
}
