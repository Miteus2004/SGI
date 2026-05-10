import * as THREE from 'three';
import { MyApp } from './MyApp.js';
import { MyGuiInterface } from './MyGuiInterface.js';
import { MyContents } from './MyContents.js';

(async () => {
	const app = new MyApp();
	app.init();
	window.app = app;
	window.THREE = THREE;

	const contents = new MyContents(app);
	await contents.init();
	app.setContents(contents);
	window.contents = contents;

	window.__BVHManager = window.__BVHManager || {};
	window.__BVHManager.pickAt = function(ndc) {
		try {
			return window.app && window.app.pickAt(ndc);
		} catch (e) {
			console.error('pickAt failed', e);
			return null;
		}
	}
	window.__BVHManager.pickCenter = function() {
		try {
			return window.app && window.app.pickCenter();
		} catch (e) {
			console.error('pickCenter failed', e);
			return null;
		}
	}

	const gui = new MyGuiInterface(app);
	gui.setContents(contents);
	gui.init();
	window.gui = gui;

	app.render();
})();
