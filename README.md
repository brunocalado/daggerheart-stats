# Daggerheart: Statistics

This module tracks rolls made by the GM (d20) and the players (Duality Dice). It automatically calculates Fear gains, critical hits, and rolls involving Hope and Fear.

[![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_a_Coffee-Donate-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/mestredigital) [![More Modules](https://img.shields.io/badge/Foundry%20VTT-More%20Modules-red?style=for-the-badge&logo=gamepad)](https://mestredigital.online/pages/projetos-en)

## Why?

Reviewing the session's dice rolls is a great way to wrap up the night. Additionally, GMs can use this data to spot players who struggled with poor rolls and may need a special moment in the upcoming session.

<p align="center"><img width="900" src="docs/preview.webp" alt="preview"></p>

<p align="center"><img width="900" src="docs/summary.webp" alt="Summary"></p>

## 🚀 Key Features

* **Automated Roll Tracking:** Automatically captures and logs D20 rolls, Duality Dice (Hope/Fear), and Critical Successes.

* **Visual Charts:** Displays an interactive bar chart of roll distributions, allowing users to visualize probability trends.

* **Detailed Statistics:**

  * **For GMs:** Tracks Total Rolls, Criticals, Fumbles, Fear Earned/Spent, and Hits/Misses.

  * **For Players:** Tracks Hope/Fear rolls, Criticals, Hits/Misses, Successes/Failures, and Hope Earned/Fear Generated from Action Rolls. In a Tag Team Roll or Group Roll, the roll of each participant counts.

* **Data Management:** Powerful tools for the GM to Export (JSON), Import, and Delete user data, including a "Wipe All Data" button.

* **Filtering:** Filter statistics by Date Range and Roll Type (Action, Reaction, or All).

* **Privacy Controls:** Settings to control visibility of hidden rolls and GM statistics for players.

## 🛠️ How to Use

1. **Access:** Click the "Chart" icon in the Token Controls (left sidebar) or the "Stats" button in the Daggerheart System Menu (right sidebar). You can use a macro too: 

```js
DaggerheartStats.Open();
```

2. **Recording:** Ensure the "Pause the acquisition of data" setting is OFF (default). The module automatically listens to chat rolls. The GM can also pause and resume recording with the "Power" icon inside the main statistics window.

3. **Management:** GMs can access the management panel via the "Gear" icon inside the main statistics window to handle data maintenance.

<p align="center"><img width="900" src="docs/settings.webp" alt="settings"></p>

Learn more at [WIKI](https://github.com/brunocalado/daggerheart-stats/wiki)

## 🚀 Installation

It needs Foundry VTT v14 and the Daggerheart system 2.14.1 or later. Install via the Foundry VTT Module browser or use this manifest link:

```js
https://github.com/brunocalado/daggerheart-stats/releases/latest/download/module.json
```

## ⚖️ Credits

* **Code License:** GNU GPLv3.

**Disclaimer:** This module is an independent creation and is not affiliated with Darrington Press. This product includes materials from the Daggerheart System Reference Document 1.0, Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at [https://www.daggerheart.com](https://www.daggerheart.com).

# 🧰 My Daggerheart Modules

| Module | Description |
| :--- | :--- |
| 💀 [**Adversary Manager**](https://github.com/brunocalado/daggerheart-advmanager) | Scale adversaries instantly and build balanced encounters. |
| 🖼️ [**Art Mapper**](https://github.com/brunocalado/dh-assets) | Automatically assigns artwork to system compendiums, actors, tokens, and custom module content — keeping your visuals organized and up to date. |
| 💥 [**Critical**](https://github.com/brunocalado/daggerheart-critical) | Animated criticals. |
| 💠 [**Custom Stat Tracker**](https://github.com/brunocalado/dh-new-stat-tracker) | Add custom trackers to actors. |
| ☠️ [**Death Moves**](https://github.com/brunocalado/daggerheart-death-moves) | Enhances the Death Move moment with a dramatic interface and full automation. |
| 📏 [**Distances**](https://github.com/brunocalado/daggerheart-distances) | Visualizes combat ranges with customizable rings and hover calculations. |
| 📦 [**Extra Content**](https://github.com/brunocalado/daggerheart-extra-content) | Homebrew content pack. |
| 😱 [**Fear Tracker**](https://github.com/brunocalado/daggerheart-fear-tracker) | Adds an animated slider bar with configurable fear tokens to the UI. |
| 🧟 [**Horde**](https://github.com/brunocalado/dh-horde) | Explode single horde tokens into dozens of individual tokens and manage their movement and stats automatically. |
| 🎁 [**Mystery Box**](https://github.com/brunocalado/dh-mystery-box) | Introduces mystery box mechanics for random loot and surprises. |
| 📝 [**Nice Sheets**](https://github.com/brunocalado/dh-nice-sheets) | An alternative character sheet with a resource sidebar, ranked trait plaques, and the character's art filling the background. |
| ⚡ [**Quick Actions**](https://github.com/brunocalado/daggerheart-quickactions) | Quick access to common mechanics like Falling Damage, Downtime, etc. |
| 📜 [**Quick Rules**](https://github.com/brunocalado/daggerheart-quickrules) | Fast and accessible reference guide for the core rules. |
| 🤖 [**Resource Macros**](https://github.com/brunocalado/daggerheart-fear-macros) | Automatically executes macros when the Fear, Hope, Stress, HP, or Armor resources change. |
| 🎲 [**Stats**](https://github.com/brunocalado/daggerheart-stats) | Tracks dice rolls from GM and Players. |
| 🧠 [**Stats Toolbox**](https://github.com/brunocalado/dh-statblock-importer) | Import actors using a statblock. |
| 🛒 [**Store**](https://github.com/brunocalado/daggerheart-store) | A dynamic, interactive, and fully configurable in-game store. |
| 🔍 [**Unidentified**](https://github.com/brunocalado/dh-unidentified) | Obfuscates item names and descriptions until they are identified by the players. |
| 🌌 [**Void**](https://github.com/brunocalado/the-void-unofficial) | Unofficial module that brings The Void playtesting content — experimental classes, subclasses, ancestries, communities, adversaries, loot, weapons, and more. |

# 🗺️ Adventures

| Adventure | Description |
| :--- | :--- |
| ✨ [**I Wish**](https://github.com/brunocalado/i-wish-daggerheart-adventure) | A wealthy merchant is cursed; one final expedition may be the only hope. |
| 💣 [**Suicide Squad**](https://github.com/brunocalado/suicide-squad-daggerheart-adventure) | Criminals forced to serve a ruthless master in a land on the brink of war. |
