import { MODULE_ID, FLAG_SCOPE, FLAG_KEY, DEFAULT_TAGS, DEFAULT_TAG_ICONS, logDebug } from './constants.js';
import { emptyHistory } from './data.js';
import { recordFearChange, recordMessage, recordUnpostedRoll, trackFear } from './recorder.js';
import { ChartWindow } from './windows/chart.js';
import { manageDiceData } from './windows/manage.js';

window.DaggerheartStats = {
    FullWipe: manageDiceData.fullWipe,
    Open: () => {
        logDebug("Opening Statistics Window (API)");
        new ChartWindow().render(true);
    }
};

//////////////////////////////////////    HOOKS    //////////////////////////////////////

/**
 * Initializes module settings and registers the API.
 * Hook: init
 */
Hooks.once('init', function () {
    game.settings.register(MODULE_ID, 'allowhiddenrolls', { name: 'Allow to Save Hidden Rolls', hint: 'If enabled, Blind and Whisper rolls will be included in the statistics.', scope: 'world', config: true, type: Boolean, default: true });
    game.settings.register(MODULE_ID, 'allowviewgmstats', { name: 'Players can see GM Stats', hint: 'If enabled, players can select the GM in the User dropdown and view their statistics.', scope: 'world', config: true, type: Boolean, default: true });
    game.settings.register(MODULE_ID, 'pausedataacq', { name: 'Pause the acquisition of data', hint: 'Stop recording new rolls temporarily.', scope: 'world', config: true, type: Boolean, default: false });
    game.settings.register(MODULE_ID, 'debugmode', { name: 'Enable Debug Mode', hint: 'Prints roll detection info to console (F12) for troubleshooting.', scope: 'world', config: true, type: Boolean, default: false });

    // Register Tags Settings
    game.settings.register(MODULE_ID, 'tagOverrides', {
        name: 'Custom Tag Names',
        scope: 'world',
        config: false,
        type: Object,
        default: DEFAULT_TAGS
    });

    game.settings.register(MODULE_ID, 'tagIcons', {
        name: 'Custom Tag Icons',
        scope: 'world',
        config: false,
        type: Object,
        default: DEFAULT_TAG_ICONS
    });

    // Register Hidden Users Setting (users hidden from statistics/summary but still tracked)
    game.settings.register(MODULE_ID, 'hiddenUsers', {
        name: 'Hidden Users',
        scope: 'world',
        config: false,
        type: Array,
        default: []
    });

    // Register Current GM Setting (which GM is displayed as the "active" GM)
    game.settings.register(MODULE_ID, 'currentGM', {
        name: 'Current GM',
        scope: 'world',
        config: false,
        type: String,
        default: ''
    });

    // Register Last Manage Tab (For UX Memory)
    game.settings.register(MODULE_ID, 'lastManageTab', {
        name: 'Last Manage Tab',
        scope: 'client',
        config: false,
        type: String,
        default: 'manage-data'
    });
});

/**
 * Sets up initial data structures for users and checks for system compatibility.
 * Hook: ready
 */
Hooks.on("ready", async function () {
    if (game.system.id !== 'daggerheart') return;

    trackFear();

    // Batch-initialize flag data for users who have no stats yet.
    // A single updateDocuments call replaces N sequential setFlag writes,
    // avoiding repeated server round-trips on worlds with many users.
    const usersToInit = game.users.contents.filter(u => !u.getFlag(FLAG_SCOPE, FLAG_KEY));
    if (usersToInit.length > 0) {
        const updates = usersToInit.map(u => ({
            _id: u.id,
            [`flags.${FLAG_SCOPE}.${FLAG_KEY}`]: emptyHistory(u)
        }));
        await User.implementation.updateDocuments(updates);
    }

    if (game.settings.get(MODULE_ID, 'pausedataacq') && game.user.isGM) { ui.notifications.warn('Daggerheart Statistics: Saving roll data is disabled'); }
});

// The first change of a world setting creates its document, later ones update it.
Hooks.on('createSetting', (setting) => { recordFearChange(setting); });
Hooks.on('updateSetting', (setting) => { recordFearChange(setting); });

Hooks.on('updateSetting', (setting) => {
    if (setting.key !== `${MODULE_ID}.pausedataacq`) return;
    Object.values(ui.windows).forEach(app => {
        if (app.id === "dhs-winapp") app.render();
    });
});

/**
 * Adds the Statistics button to the Scene Controls (left sidebar).
 * Hook: getSceneControlButtons
 */
Hooks.on('getSceneControlButtons', function (controls) {
    if (game.system.id !== 'daggerheart') return;
    let bar = controls.tokens ?? controls.find(c => c.name === 'token');
    if (!bar) return;
    const btnData = {
        name: "dices",
        title: 'Daggerheart Statistics',
        icon: 'fas fa-chart-bar',
        onChange: () => {
            logDebug("Opening Statistics Window");
            new ChartWindow().render(true);
        },
        button: true
    };
    if(Array.isArray(bar.tools)) bar.tools.push(btnData); else bar.tools.dices = btnData;
});

/**
 * Adds the Statistics button to the Daggerheart System Menu (right sidebar).
 * Hook: renderDaggerheartMenu
 */
Hooks.on("renderDaggerheartMenu", (app, element, data) => {
    const html = element instanceof jQuery ? element[0] : element;

    const myButton = document.createElement("button");
    myButton.type = "button";
    myButton.innerHTML = `<i class="fas fa-chart-bar"></i> Stats`;
    myButton.style.marginTop = "10px";
    myButton.style.width = "100%";

    myButton.onclick = () => {
        if (window.DaggerheartStats) {
            window.DaggerheartStats.Open();
        } else {
            ui.notifications.error("Daggerheart Stats module not fully initialized.");
        }
    };

    const fieldset = html.querySelector("fieldset");
    if (fieldset) {
        const newFieldset = document.createElement("fieldset");
        const legend = document.createElement("legend");
        legend.innerText = "Statistics";
        newFieldset.appendChild(legend);
        newFieldset.appendChild(myButton);
        fieldset.after(newFieldset);
    } else {
        html.appendChild(myButton);
    }
});

Hooks.on('createChatMessage', (message) => { recordMessage(message); });

// The braces matter: the system cancels the roll when a listener returns false.
Hooks.on('daggerheart.postRollDuality', (config) => { recordUnpostedRoll(config); });
