// SPDX-License-Identifier: GPL-3.0-or-later
import { mount } from "svelte";
import "./styles/base.css";
import App from "./ui/App.svelte";
import ComponentSheet from "./ui/ComponentSheet.svelte";

const target = document.getElementById("app");
if (!target) throw new Error("#app is missing from index.html");

// /components: the base components on one page, for checking them against the mockups. Not linked;
// the router (T-0021) takes this over.
mount(location.pathname === "/components" ? ComponentSheet : App, { target });
