/*!
 * Daggerheart: Stats
 * 2026 https://github.com/brunocalado
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3.
 */

import { MODULE_ID, FLAG_SCOPE, FLAG_KEY, DEFAULT_TAGS, DEFAULT_TAG_ICONS, AVAILABLE_ICONS, HandlebarsApplicationMixin, ApplicationV2 } from '../constants.js';
import { getUsersOptions, emptyHistory, historyReplacement, isHistory } from '../data.js';

//////////////////////////////////////    MANAGE DATA CLASS    //////////////////////////////////////

export class manageDiceData extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: "dhs-winapp-mngdata",
        tag: "div",
        classes: ["dhs-app-window", "dhs-management-ui"],
        window: { title: "Manage Daggerheart Data", resizable: false },
        position: { width: 900, height: "auto" },
        actions: {
            exportData: manageDiceData._onExport,
            importData: manageDiceData._onImport,
            deleteData: manageDiceData._onDelete,
            deleteDate: manageDiceData._onDeleteDate,
            fullWipe: manageDiceData.fullWipe,
            saveTags: manageDiceData._onSaveTags,
            resetTags: manageDiceData._onResetTags,
            toggleVisibility: manageDiceData._onToggleVisibility,
            setCurrentGM: manageDiceData._onSetCurrentGM
        }
    };

    static get PARTS() { return { content: { template: `modules/${MODULE_ID}/templates/management.hbs` } }; }

    async _prepareContext(options) {
        let whichuser = getUsersOptions();
        let users = game.users.contents;

        // Get hidden users list
        const hiddenUsers = game.settings.get(MODULE_ID, 'hiddenUsers') || [];

        // Get current GM setting
        let currentGM = game.settings.get(MODULE_ID, 'currentGM') || '';

        // If no currentGM is set, default to first GM
        const allGMs = users.filter(u => u.isGM);
        if (!currentGM && allGMs.length > 0) {
            currentGM = allGMs[0].name;
        }

        // Check if there are multiple GMs
        const hasMultipleGMs = allGMs.length > 1;

        // Prepare Tags List for Edition
        const currentTags = game.settings.get(MODULE_ID, 'tagOverrides');
        const currentIcons = game.settings.get(MODULE_ID, 'tagIcons');

        const editableTags = Object.keys(DEFAULT_TAGS).map(key => {
            const currentIcon = currentIcons[key] !== undefined ? currentIcons[key] : DEFAULT_TAG_ICONS[key];
            return {
                key: key,
                default: DEFAULT_TAGS[key],
                current: currentTags[key] || DEFAULT_TAGS[key],
                currentIcon: currentIcon,
                iconOptions: AVAILABLE_ICONS.map(icon => ({ value: icon, isSelected: icon === currentIcon }))
            };
        });

        return {
            whichuser: whichuser,
            users: users.map(u => ({
                name: u.name,
                id: u.id,
                isHidden: hiddenUsers.includes(u.name),
                isGM: u.isGM,
                isCurrentGM: u.name === currentGM
            })),
            hasMultipleGMs: hasMultipleGMs,
            tags: editableTags
        };
    }

    async _onFirstRender(context, options) {
        await super._onFirstRender(context, options);
        // Close icon pickers when clicking outside. The root element survives re-renders, so this is added once.
        this.element.addEventListener('click', () => {
            this.element.querySelectorAll('.icon-picker-container.active').forEach(c => c.classList.remove('active'));
        });
    }

    _onRender(context, options) {
        const select = this.element.querySelector('#select-usertomanage');
        if(select) { this.updateDateList(select.value); select.addEventListener('change', (e) => this.updateDateList(e.target.value)); }

        // Restore Last Active Tab
        const tabButtons = this.element.querySelectorAll('.dhs-tab-btn');
        const tabPanels = this.element.querySelectorAll('.tab-content');
        const storedTab = game.settings.get(MODULE_ID, 'lastManageTab');
        const lastTab = [...tabButtons].some(b => b.dataset.tab === storedTab) ? storedTab : 'user-management';

        tabButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === lastTab);
            btn.addEventListener('click', (e) => {
                const tabId = e.currentTarget.dataset.tab;
                tabButtons.forEach(b => b.classList.remove('active'));
                tabPanels.forEach(p => p.classList.remove('active'));
                e.currentTarget.classList.add('active');
                const panel = this.element.querySelector(`#tab-${tabId}`);
                if (panel) panel.classList.add('active');
                game.settings.set(MODULE_ID, 'lastManageTab', tabId);
            });
        });

        tabPanels.forEach(panel => {
            panel.classList.toggle('active', panel.id === `tab-${lastTab}`);
        });

        // Icon Picker: Toggle open/close on trigger click
        this.element.querySelectorAll('.icon-picker-trigger').forEach(trigger => {
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const container = trigger.closest('.icon-picker-container');
                // Close all other pickers first
                this.element.querySelectorAll('.icon-picker-container.active').forEach(c => {
                    if (c !== container) c.classList.remove('active');
                });
                container.classList.toggle('active');
            });
        });

        // Icon Picker: Select an icon option
        this.element.querySelectorAll('.icon-option').forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();
                const container = option.closest('.icon-picker-container');
                const iconValue = option.dataset.value;

                // Update hidden input
                const hiddenInput = container.querySelector('.tag-icon-input');
                if (hiddenInput) hiddenInput.value = iconValue;

                // Update trigger display
                const triggerIcon = container.querySelector('.icon-picker-trigger i');
                if (triggerIcon) {
                    triggerIcon.className = iconValue || 'fas fa-ban';
                    if (!iconValue) triggerIcon.style.opacity = '0.3';
                    else triggerIcon.style.opacity = '1';
                }

                // Update selected state
                container.querySelectorAll('.icon-option').forEach(o => o.classList.remove('selected'));
                option.classList.add('selected');

                // Close picker
                container.classList.remove('active');
            });
        });
    }

    updateDateList(userName) {
        const user = game.users.getName(userName);
        if (!user) return;
        const dateList = this.element.querySelector('#list-dates');
        if (!dateList) return;
        dateList.innerHTML = '';
        const flags = user.getFlag(FLAG_SCOPE, FLAG_KEY);
        if (!flags) return;

        let dates = Object.keys(flags);
        dates.sort((a, b) => {
            let dateA = new Date(a.split('/').reverse().join('-'));
            let dateB = new Date(b.split('/').reverse().join('-'));
            return dateA - dateB;
        });

        const container = document.createElement('div');
        container.classList.add('dates-list-container');
        for (let d of dates) {
            const tag = document.createElement('div');
            tag.classList.add('date-tag');
            tag.dataset.action = 'deleteDate';
            tag.dataset.date = d;
            tag.dataset.user = userName;
            const icon = document.createElement('i');
            icon.className = 'fas fa-trash';
            tag.append(icon, ` ${d}`);
            container.appendChild(tag);
        }
        dateList.appendChild(container);
    }

    static async _onExport(event, target) {
        const userName = target.dataset.user || this.element.querySelector('#select-usertomanage')?.value;
        const user = game.users.getName(userName);
        const flags = user.getFlag(FLAG_SCOPE, FLAG_KEY);
        if (flags) {
            const blob = new Blob([JSON.stringify(flags, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `dhs-${userName}.json`;
            a.click();
            URL.revokeObjectURL(url);
        }
    }

    static async _onDelete(event, target) {
        const userName = target.dataset.user || this.element.querySelector('#select-usertomanage')?.value;
        const user = game.users.getName(userName);
        if (user) {
            await user.update(historyReplacement(user, emptyHistory(user)));
            ui.notifications.info(`Data deleted for ${user.name}`);
        }
    }

    static async _onImport(event, target) {
        const userName = target.dataset.user;
        const user = game.users.getName(userName);
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (file) {
                try {
                    const text = await foundry.utils.readTextFromFile(file);
                    const history = JSON.parse(text);
                    // The import erases the current history, so a wrong file must stop here.
                    if (!isHistory(history)) throw new Error("Not a Daggerheart: Stats export.");
                    await user.update(historyReplacement(user, history));
                    ui.notifications.info(`Data imported for ${user.name}`);
                } catch (err) {
                    ui.notifications.error("Invalid JSON file or error reading file.");
                    console.error(err);
                }
            }
        };
        input.click();
    }

    static async _onDeleteDate(event, target) {
        const user = game.users.getName(target.dataset.user);
        const history = foundry.utils.deepClone(user.getFlag(FLAG_SCOPE, FLAG_KEY)) ?? {};
        delete history[target.dataset.date];
        await user.update(historyReplacement(user, foundry.utils.isEmpty(history) ? emptyHistory(user) : history));
        target.remove();
    }

    static async _onSaveTags(event, target) {
        const container = this.element.querySelector('.tags-container');
        if (!container) return;
        let newTags = {};
        let newIcons = {};
        container.querySelectorAll('.tag-input').forEach(inp => {
            const key = inp.name;
            if (key) newTags[key] = inp.value || DEFAULT_TAGS[key];
        });
        container.querySelectorAll('.tag-icon-input').forEach(inp => {
            const key = inp.name.replace('_icon', '');
            if (key) newIcons[key] = inp.value;
        });
        await game.settings.set(MODULE_ID, 'tagOverrides', newTags);
        await game.settings.set(MODULE_ID, 'tagIcons', newIcons);
        ui.notifications.info("Tags saved successfully.");
    }

    static async _onResetTags(event, target) {
        await game.settings.set(MODULE_ID, 'tagOverrides', DEFAULT_TAGS);
        await game.settings.set(MODULE_ID, 'tagIcons', DEFAULT_TAG_ICONS);
        ui.notifications.info("Tags reset to defaults.");
        this.render();
    }

    static async _onToggleVisibility(event, target) {
        const userName = target.dataset.user;
        let hiddenUsers = game.settings.get(MODULE_ID, 'hiddenUsers') || [];
        if (hiddenUsers.includes(userName)) {
            hiddenUsers = hiddenUsers.filter(u => u !== userName);
        } else {
            hiddenUsers.push(userName);
        }
        await game.settings.set(MODULE_ID, 'hiddenUsers', hiddenUsers);
        this.render();
    }

    static async _onSetCurrentGM(event, target) {
        const gmName = target.dataset.user;
        await game.settings.set(MODULE_ID, 'currentGM', gmName);
        ui.notifications.info(`${gmName} is now the active GM for statistics.`);
        this.render();
    }

    static async fullWipe() {
        const confirm = await foundry.applications.api.DialogV2.confirm({
            window: { title: "Warning!" },
            content: `
                <div style="text-align: center;">
                    <h3 style="color: #D32F2F; margin-bottom: 10px;">DANGER ZONE</h3>
                    <p>Are you sure you want to <b>WIPE ALL DATA</b> for <b>ALL USERS</b>?</p>
                    <p style="font-size: 0.9em; color: #666;">This action cannot be undone.</p>
                </div>
            `,
            rejectClose: false,
            modal: true
        });

        if (confirm) {
            // One batched call for all users, instead of a round trip per user.
            await User.implementation.updateDocuments(game.users.map(u => historyReplacement(u, emptyHistory(u))));
            ui.notifications.info("All Daggerheart Stats data has been wiped.");
        }
    }
}
