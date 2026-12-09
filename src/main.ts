// SPDX-License-Identifier: GPL-3.0-or-later
import { mount, type Component } from "svelte";
import "./styles/base.css";
import App from "./ui/App.svelte";
import ComponentSheet from "./ui/ComponentSheet.svelte";
import PlayScreen from "./ui/play/PlayScreen.svelte";

const target = document.getElementById("app");
if (!target) throw new Error("#app is missing from index.html");

// /play: the play screen; /components: the base components on one page, for checking them against
// the mockups (not linked). The router (T-0021) takes this over.
const pages: Readonly<Record<string, Component>> = { "/play": PlayScreen, "/components": ComponentSheet };
mount(pages[location.pathname] ?? App, { target });
