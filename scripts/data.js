/*!
 * Daggerheart: Stats
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID, FLAG_SCOPE, FLAG_KEY } from './constants.js';

//////////////////////////////////////    DATA CLASS    //////////////////////////////////////

/**
 * Data structure representing a user's dice statistics for a specific period (usually a day).
 */
export class UserDices {
    /**
     * @param {string} username - The name of the user.
     */
    constructor(username) {
        this.username = username;

        this.d20Count = 0;
        this.gmCrits = 0;

        // GM Stats
        this.gmFearGain = 0;
        this.gmFearSpend = 0;
        this.gmFumbles = 0;
        this.gmHits = 0;
        this.gmMisses = 0;

        // Player Hit and Miss statistics
        this.playerHits = 0;
        this.playerMisses = 0;
        // Player Success and Failure (when difficulty threshold is set)
        this.playerSuccesses = 0;
        this.playerFailures = 0;
        // Hope Earned & Fear Generated (Action Rolls Only)
        this.playerHopeEarned = 0;
        this.playerFearGenerated = 0;

        this.d20Totals = {};
        this.d20ActionTotals = {};
        this.d20ReactionTotals = {};

        this.dualityTotals = {};
        this.actionTotals = {};
        this.reactionTotals = {};

        this.duality = { count: 0, hope: 0, fear: 0, crit: 0, totalSum: 0 };
        this.actionStats = { count: 0, hope: 0, fear: 0, crit: 0 };
        this.reactionStats = { count: 0, hope: 0, fear: 0, crit: 0 };
    }

    /**
     * Adds a d20 roll of the GM.
     *
     * @param {{total: number, isCritical: boolean, isFumble: boolean}} roll - The result.
     * @param {"action"|"reaction"} type - The type of roll.
     */
    registerD20Roll({ total, isCritical, isFumble }, type) {
        this.d20Count++;
        if (isCritical) this.gmCrits++;
        if (isFumble) this.gmFumbles++;

        for (const totals of [this.d20Totals, type === "reaction" ? this.d20ReactionTotals : this.d20ActionTotals]) {
            totals[total] = (totals[total] ?? 0) + 1;
        }
    }

    /**
     * Adds a Duality roll of a player.
     *
     * @param {{duality: "hope"|"fear", isCritical: boolean, total: number}} roll - The result. A critical has duality "hope".
     * @param {"action"|"reaction"} type - The type of roll.
     */
    registerDualityRoll({ duality, isCritical, total }, type) {
        const isReaction = type === "reaction";

        for (const stats of [this.duality, isReaction ? this.reactionStats : this.actionStats]) {
            stats.count++;
            stats[duality]++;
            if (isCritical) stats.crit++;
        }
        this.duality.totalSum += total;

        for (const totals of [this.dualityTotals, isReaction ? this.reactionTotals : this.actionTotals]) {
            totals[total] = (totals[total] ?? 0) + 1;
        }

        // Hope Earned and Fear Generated count action rolls only.
        if (isReaction) return;
        if (duality === "hope") this.playerHopeEarned++;
        else this.playerFearGenerated++;
    }
}

//////////////////////////////////////    STORED HISTORY    //////////////////////////////////////

/**
 * Key of today's entry in a stored history.
 *
 * @returns {string} The date as DD/MM/YYYY.
 */
export function todayKey() {
    return new Date().toLocaleDateString('en-GB');
}

/**
 * A history that holds only an empty entry for today.
 * Spread to a plain object: ObjectField._cast wipes non-plain (class) instances to {}.
 *
 * @param {User} user - The user the history belongs to.
 * @returns {Object<string, object>} The history, keyed by date.
 */
export function emptyHistory(user) {
    return { [todayKey()]: { ...new UserDices(user.name) } };
}

/**
 * Update data that replaces a user's whole history. A plain flag write merges instead,
 * so dates missing from the new history would survive it.
 *
 * @param {User} user - The user to update.
 * @param {Object<string, object>} history - The new history, keyed by date.
 * @returns {object} Data for User#update or User.updateDocuments.
 */
export function historyReplacement(user, history) {
    return {
        _id: user.id,
        [`flags.${FLAG_SCOPE}.${FLAG_KEY}`]: foundry.data.operators.ForcedReplacement.create(history)
    };
}

/**
 * Whether imported JSON has the shape of a stored history.
 *
 * @param {*} data - The parsed JSON.
 * @returns {boolean}
 */
export function isHistory(data) {
    if (!foundry.utils.isPlainObject(data)) return false;
    const days = Object.entries(data);
    return days.length > 0 && days.every(([date, day]) =>
        /^\d{2}\/\d{2}\/\d{4}$/.test(date) && foundry.utils.isPlainObject(day));
}

//////////////////////////////////////    UTILITY FUNCTIONS    //////////////////////////////////////

/**
 * Generates HTML options for the user selection dropdown.
 * Filters out hidden users based on settings.
 *
 * @param {string|null} [selected] - Name of the user to preselect.
 * @returns {string} HTML string of <option> elements.
 */
export function getUsersOptions(selected = null) {
    const hiddenUsers = game.settings.get(MODULE_ID, 'hiddenUsers');
    const showGMs = game.user.isGM || game.settings.get(MODULE_ID, 'allowviewgmstats');

    return game.users.contents
        .filter(u => (showGMs || !u.isGM) && !hiddenUsers.includes(u.name))
        .map(u => {
            const name = foundry.utils.escapeHTML(u.name);
            return `<option value="${name}"${u.name === selected ? ' selected' : ''}>${name}</option>`;
        })
        .join('');
}

/**
 * Aggregates data for a specific user over a date range and prepares chart data.
 * 
 * @param {string} datefrom - Start date (DD/MM/YYYY).
 * @param {string} dateto - End date (DD/MM/YYYY).
 * @param {string} theuser - The username to aggregate data for.
 * @param {string} [filterType='all'] - Filter for roll type ('all', 'action', 'reaction').
 * @returns {object} Aggregated statistics and HTML content for the chart.
 */
export function updatedata(datefrom, dateto, theuser, filterType = 'all') {
    let theuserObj = game.users.find(f => f.name === theuser);
    let theusercolor = theuserObj ? theuserObj.color : "#000000";
    let isSelectedGM = theuserObj ? theuserObj.isGM : false;
    let userflag = theuserObj?.getFlag(FLAG_SCOPE, FLAG_KEY);
    let result = sumInRange(userflag, datefrom, dateto, filterType);

    let appcontent = "";
    let chartData = {};

    if (isSelectedGM) {
        if (filterType === 'action') chartData = result.d20ActionTotals;
        else if (filterType === 'reaction') chartData = result.d20ReactionTotals;
        else chartData = result.d20Totals;
    } else {
        if (filterType === 'action') chartData = result.actionTotals;
        else if (filterType === 'reaction') chartData = result.reactionTotals;
        else chartData = result.dualityTotals;
    }

    let keys = Object.keys(chartData).map(Number).sort((a,b) => a - b);
    let minVal = 0;
    let maxVal = 0;

    if (keys.length > 0) { minVal = keys[0]; maxVal = keys[keys.length - 1]; }
    else { if (isSelectedGM) { minVal = 1; maxVal = 20; } else { minVal = 2; maxVal = 24; } }

    let displayMax = 0;
    for (let val of keys) { if (chartData[val] > displayMax) displayMax = chartData[val]; }

    for(let i = minVal; i <= maxVal; i++) {
        // Stored values can be edited by the user they belong to, so only a number reaches the HTML.
        let count = Number(chartData[i]) || 0;
        let percentage = displayMax !== 0 ? Math.round((100 * count) / displayMax) : 0;
        let totalGraphRolls = Object.values(chartData).reduce((a, b) => a + b, 0);
        let realPerc = totalGraphRolls !== 0 ? Math.round((10000 * count) / totalGraphRolls) / 100 : 0;

        appcontent += `
        <div class="bar-group">
            <div class="bar-container">
                <div data-hover-text="${count} (${realPerc}%)" class="bar" style="height: ${percentage}%; background-color: ${theusercolor};"></div>
            </div>
            <div class="dicenlabel">
                <div class="bar-label">${i}</div>
            </div>
        </div>`;
    }

    return {
        chartData: chartData,
        dualityCount: result.currentStats.count,
        dualityHope: result.currentStats.hope,
        dualityFear: result.currentStats.fear,
        dualityCrit: result.currentStats.crit,

        // GM Stats
        gmD20Count: result.gmD20Count,
        gmCrits: result.gmCrits,
        gmFearGain: result.gmFearGain,
        gmFearSpend: result.gmFearSpend,
        gmFumbles: result.gmFumbles,
        gmHits: result.gmHits,
        gmMisses: result.gmMisses,

        // Raw Arrays for Math
        d20Totals: result.d20Totals,
        dualityTotals: result.dualityTotals,

        // Player Stats
        playerHits: result.playerHits,
        playerMisses: result.playerMisses,
        playerSuccesses: result.playerSuccesses,
        playerFailures: result.playerFailures,
        playerHopeEarned: result.playerHopeEarned,
        playerFearGenerated: result.playerFearGenerated,

        appcontent: appcontent
    };
}

/**
 * Sums up statistics from the stored flag data within a specified date range.
 * 
 * @param {object} data - The user's flag data object containing daily stats.
 * @param {string} startDate - Start date string.
 * @param {string} endDate - End date string.
 * @param {string} [filterType='all'] - Filter type.
 * @returns {object} An object containing summed totals and statistics.
 */
export function sumInRange(data, startDate, endDate, filterType = 'all') {
    let start = new Date(startDate.split('/').reverse().join('-'));
    let end = new Date(endDate.split('/').reverse().join('-'));

    let result = {
        dualityTotals: {}, actionTotals: {}, reactionTotals: {}, currentStats: { count: 0, hope: 0, fear: 0, crit: 0 },
        gmD20Count: 0, gmCrits: 0,
        gmFearGain: 0, gmFearSpend: 0, gmFumbles: 0, gmHits: 0, gmMisses: 0,
        playerHits: 0, playerMisses: 0, playerSuccesses: 0, playerFailures: 0, playerHopeEarned: 0, playerFearGenerated: 0,
        d20Totals: {}, d20ActionTotals: {}, d20ReactionTotals: {}
    };

    if (!data) return result;

    for (let date in data) {
        let currentDate = new Date(date.split('/').reverse().join('-'));
        if (currentDate >= start && currentDate <= end) {
            let dayData = data[date];

            // GM D20 Roll Calculation (Filtered)
            let gmDayCount = 0;
            let targetGMArray = dayData.d20Totals; // default 'all'
            if (filterType === 'action') targetGMArray = dayData.d20ActionTotals;
            if (filterType === 'reaction') targetGMArray = dayData.d20ReactionTotals;

            if (targetGMArray) {
                for (let key in targetGMArray) {
                    gmDayCount += targetGMArray[key];
                }
            }
            result.gmD20Count += gmDayCount;

            if (dayData.gmCrits) result.gmCrits += dayData.gmCrits;

            // Sum GM Stats
            if (dayData.gmFearGain) result.gmFearGain += dayData.gmFearGain;
            if (dayData.gmFearSpend) result.gmFearSpend += dayData.gmFearSpend;
            if (dayData.gmFumbles) result.gmFumbles += dayData.gmFumbles;

            // Filter Hit/Miss for GM (Action Only)
            if (filterType !== 'reaction') {
                if (dayData.gmHits) result.gmHits += dayData.gmHits;
                if (dayData.gmMisses) result.gmMisses += dayData.gmMisses;
            }

            // Sum Player Stats
            // Filter Hit/Miss for Players (Action Only)
            if (filterType !== 'reaction') {
                if (dayData.playerHits) result.playerHits += dayData.playerHits;
                if (dayData.playerMisses) result.playerMisses += dayData.playerMisses;
                if (dayData.playerSuccesses) result.playerSuccesses += dayData.playerSuccesses;
                if (dayData.playerFailures) result.playerFailures += dayData.playerFailures;
                if (dayData.playerHopeEarned) result.playerHopeEarned += dayData.playerHopeEarned;
                if (dayData.playerFearGenerated) result.playerFearGenerated += dayData.playerFearGenerated;
            }

            const sumObj = (target, source) => { if(!source) return; for (let val in source) { if (!target[val]) target[val] = 0; target[val] += source[val]; } };
            sumObj(result.d20Totals, dayData.d20Totals);
            sumObj(result.d20ActionTotals, dayData.d20ActionTotals);
            sumObj(result.d20ReactionTotals, dayData.d20ReactionTotals);

            let sourceStats = null;
            let sourceTotals = null;

            if (filterType === 'action') { sourceStats = dayData.actionStats; sourceTotals = dayData.actionTotals; }
            else if (filterType === 'reaction') { sourceStats = dayData.reactionStats; sourceTotals = dayData.reactionTotals; }
            else { sourceStats = dayData.duality; sourceTotals = dayData.dualityTotals; }

            if (sourceStats) {
                result.currentStats.count += (sourceStats.count || 0);
                result.currentStats.hope += (sourceStats.hope || 0);
                result.currentStats.fear += (sourceStats.fear || 0);
                result.currentStats.crit += (sourceStats.crit || 0);
            }

            if (sourceTotals) {
                 if (Array.isArray(sourceTotals)) {
                    sourceTotals.forEach((count, val) => {
                        if (count > 0) {
                            if (filterType === 'action') { if(!result.actionTotals[val]) result.actionTotals[val] = 0; result.actionTotals[val] += count; }
                            else if (filterType === 'reaction') { if(!result.reactionTotals[val]) result.reactionTotals[val] = 0; result.reactionTotals[val] += count; }
                            else { if(!result.dualityTotals[val]) result.dualityTotals[val] = 0; result.dualityTotals[val] += count; }
                        }
                    });
                } else {
                    for(let val in sourceTotals) {
                        let count = sourceTotals[val];
                        if (filterType === 'action') { if(!result.actionTotals[val]) result.actionTotals[val] = 0; result.actionTotals[val] += count; }
                        else if (filterType === 'reaction') { if(!result.reactionTotals[val]) result.reactionTotals[val] = 0; result.reactionTotals[val] += count; }
                        else { if(!result.dualityTotals[val]) result.dualityTotals[val] = 0; result.dualityTotals[val] += count; }
                    }
                }
            }
        }
    }
    return result;
}

/**
 * Generates HTML options for date selection based on available data for a user.
 * 
 * @param {string} user - The username.
 * @returns {{messagealldatesfrom: string, messagealldatesto: string}} HTML options for from/to selects.
 */
export function populatedates(user) {
    let uObj = game.users.find(f => f.name === user);
    if (!uObj) return { messagealldatesfrom: "", messagealldatesto: "" };
    let flags = uObj.getFlag(FLAG_SCOPE, FLAG_KEY);
    if(!flags) return { messagealldatesfrom: "", messagealldatesto: "" };

    let alldates = Object.keys(flags);

    // Sort dates chronologically
    alldates.sort((a, b) => {
        let dateA = new Date(a.split('/').reverse().join('-'));
        let dateB = new Date(b.split('/').reverse().join('-'));
        return dateA - dateB;
    });

    let opts = '';
    for (let d of alldates) {
        const date = foundry.utils.escapeHTML(d);
        opts += `<option value="${date}">${date}</option>`;
    }
    return { messagealldatesfrom: opts, messagealldatesto: opts };
}
