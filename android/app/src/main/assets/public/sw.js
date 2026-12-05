/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "shusto-logo.png",
    "revision": "538eec3cb19d7bf1fd6052207b9f33c2"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "d529326a0397b0265fec620921505fb2"
  }, {
    "url": "pwa-512x512.png",
    "revision": "8adb6abbe3e64d6d88012c373ff1e7b1"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4958f07bffeb444b85ef544e8abae814"
  }, {
    "url": "index.html",
    "revision": "a717d0eb49a203839ef40da9dd85ee44"
  }, {
    "url": "icon-512.png",
    "revision": "538eec3cb19d7bf1fd6052207b9f33c2"
  }, {
    "url": "icon-192.png",
    "revision": "16616853d4a4314f0ad7ec8adae73386"
  }, {
    "url": "google10df0698df9a0a1a.html",
    "revision": "9d001f7b63870b7221293272bd8fbe87"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "065f58b8a1112c4eebb93f291dcaed5a"
  }, {
    "url": "app-icon-512.png",
    "revision": "538eec3cb19d7bf1fd6052207b9f33c2"
  }, {
    "url": "assets/workbox-window.prod.es5-BBnX5xw4.js",
    "revision": null
  }, {
    "url": "assets/web-pUbvm0UN.js",
    "revision": null
  }, {
    "url": "assets/purify.es-C5sFdLyp.js",
    "revision": null
  }, {
    "url": "assets/index.es-BsTMgUEN.js",
    "revision": null
  }, {
    "url": "assets/index-CcByp4_C.css",
    "revision": null
  }, {
    "url": "assets/index-C-zigUoI.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "065f58b8a1112c4eebb93f291dcaed5a"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4958f07bffeb444b85ef544e8abae814"
  }, {
    "url": "pwa-512x512.png",
    "revision": "8adb6abbe3e64d6d88012c373ff1e7b1"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "d529326a0397b0265fec620921505fb2"
  }, {
    "url": "manifest.webmanifest",
    "revision": "406857750445ecd0a79430676eec5432"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//, /^\/direct-api\//, /^\/__\//, /^\/google10df0698df9a0a1a\.html$/]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
