"use client";

import { useEffect } from "react";

// 本番ビルドでのみService Workerを登録する (開発中はキャッシュが邪魔になるため)
// 新しいバージョンを検知したら自動でリロードして、古いキャッシュの画面が残らないようにする
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    // 初回登録時のcontrollerchange (claim) ではリロードしない
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        // 起動のたびに更新チェック
        reg.update().catch(() => {});
      })
      .catch(() => {});
  }, []);

  return null;
}
