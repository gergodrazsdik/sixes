// SPDX-License-Identifier: GPL-3.0-or-later
import { mount } from "svelte";
import "./styles/base.css";
import Root from "./ui/Root.svelte";

const target = document.getElementById("app");
if (!target) throw new Error("#app is missing from index.html");

mount(Root, { target });
