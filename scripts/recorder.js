/*!
 * Daggerheart: Stats
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID, FLAG_SCOPE, FLAG_KEY, logDebug } from './constants.js';
import { UserDices, todayKey } from './data.js';

//////////////////////////////////////    ROLL AND FEAR RECORDER    //////////////////////////////////////

/** Edits still being saved, chained so that each one starts from the result of the one before. */
let pendingEdit = Promise.resolve();

/** The last known Fear, to tell how much a change gained or spent. */
let lastFear = 0;

const isPaused = () => game.settings.get(MODULE_ID, 'pausedataacq');
const rollType = actionType => actionType === 'reaction' ? 'reaction' : 'action';
const fearSetting = () => CONFIG.DH.SETTINGS.gameSettings.Resources.Fear;

/**
 * Changes the current user's stats for today.
 * Edits run one after the other: each one reads the stored day first, so two overlapping edits would
 * start from the same numbers and one of them would be lost.
 *
 * @param {(stats: UserDices) => void} change - Applies the change to today's stats.
 * @returns {Promise<void>} Resolves once the change is saved.
 */
function editToday(change) {
    pendingEdit = pendingEdit.then(async () => {
        const day = todayKey();
        // getFlag returns a live reference: changing it in place would turn the update into a no-op.
        const stored = foundry.utils.deepClone(game.user.getFlag(FLAG_SCOPE, FLAG_KEY)?.[day] ?? {});
        const stats = Object.assign(new UserDices(game.user.name), stored);
        change(stats);
        // Only today is written: a flag update merges, so the other dates stay as they are.
        // Spread to a plain object: ObjectField._cast wipes non-plain (class) instances to {}.
        await game.user.setFlag(FLAG_SCOPE, FLAG_KEY, { [day]: { ...stats } });
        logDebug("Saved today's stats:", stats);
    }).catch(err => console.error("DHS | Failed to save stats:", err));
    return pendingEdit;
}

/**
 * Whether an attack hit and missed any of its targets. An attack counts at most one hit and one miss,
 * however many targets it had.
 *
 * @param {object} system - The message data (DhActorRoll).
 * @returns {{hit: boolean, miss: boolean}}
 */
function attackOutcome({ targets, currentHitTargets }) {
    // Without stored targets, currentHitTargets falls back to the tokens selected right now.
    if (!targets.length) return { hit: false, miss: false };
    return { hit: currentHitTargets.length > 0, miss: currentHitTargets.length < targets.length };
}

/**
 * Records a d20 roll of the GM.
 *
 * @param {object} system - The message data (DhActorRoll).
 */
function recordAdversaryRoll(system) {
    const roll = system.roll;
    if (!roll) return; // A save request has the type of an adversary roll, but no roll.

    // Everything is read now: targets and dice can change while an earlier edit is being saved.
    const { total, isCritical } = roll;
    const isFumble = roll.d20.total === 1;
    const type = rollType(roll.options.actionType);
    const { hit, miss } = attackOutcome(system);

    editToday(stats => {
        stats.registerD20Roll({ total, isCritical, isFumble }, type);
        if (hit) stats.gmHits++;
        if (miss) stats.gmMisses++;
    });
}

/**
 * Records a Duality roll of a player.
 *
 * @param {object} system - The message data (DhActorRoll).
 */
function recordDualityRoll(system) {
    const roll = system.roll;
    if (!roll) return;

    const { duality, isCritical, total } = roll;
    const type = rollType(roll.options.actionType);
    const difficulty = roll.options.roll?.difficulty;
    const { hit, miss } = attackOutcome(system);

    editToday(stats => {
        stats.registerDualityRoll({ duality, isCritical, total }, type);
        if (hit) stats.playerHits++;
        if (miss) stats.playerMisses++;
        if (difficulty) {
            if (isCritical || total >= difficulty) stats.playerSuccesses++;
            else stats.playerFailures++;
        }
    });
}

/**
 * Records a roll posted to chat by the current user.
 *
 * @param {ChatMessage} message - The message that was created.
 */
export function recordMessage(message) {
    if (!message.isAuthor || isPaused()) return;
    if (message.whisper.length && !game.settings.get(MODULE_ID, 'allowhiddenrolls')) return;
    // The combined result of a Tag Team Roll or Group Roll: its rolls were already counted one by one.
    if (message.type === 'dualityRoll' && message.flags.core?.RollTable) return;

    if (game.user.isGM && message.type === 'adversaryRoll') recordAdversaryRoll(message.system);
    else if (!game.user.isGM && message.type === 'dualityRoll') recordDualityRoll(message.system);
}

/**
 * Records a Duality roll that never becomes a chat message of its own. The system rolls the members of a
 * Tag Team Roll and of a Group Roll this way, and only posts the combined result.
 * Hits, Misses, Successes and Failures are left out: the combined roll settles those, once for everybody.
 * The hidden rolls setting does not apply: there is no message to hide, and the dialog shows the result to everybody.
 *
 * @param {object} config - The roll config the system passes to its postRoll hooks.
 */
export function recordUnpostedRoll(config) {
    if (!config.skips?.createMessage || !config.evaluated) return;
    if (game.user.isGM || isPaused()) return;

    const { duality, isCritical, total } = config.evaluated;
    const type = rollType(config.actionType);
    editToday(stats => stats.registerDualityRoll({ duality, isCritical, total }, type));
}

/** Remembers the current Fear, so that the next change can be read as a gain or a spend. */
export function trackFear() {
    lastFear = game.settings.get(CONFIG.DH.id, fearSetting());
}

/**
 * Records a change of the Fear resource on every connected GM.
 *
 * @param {Setting} setting - The world setting that was created or updated.
 */
export function recordFearChange(setting) {
    if (setting.key !== `${CONFIG.DH.id}.${fearSetting()}`) return;
    const previous = lastFear;
    trackFear(); // Also while paused: otherwise the change would be counted after recording resumes.
    const change = lastFear - previous;
    if (!change || !game.user.isGM || isPaused()) return;

    editToday(stats => {
        if (change > 0) stats.gmFearGain += change;
        else stats.gmFearSpend -= change;
    });
}
