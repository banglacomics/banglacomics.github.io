let offlineReady;
async function readCatalogue(file) {
  if (location.protocol === "file:") {
    if (!offlineReady) offlineReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "js/offline.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("অফলাইন তথ্য পাওয়া যায়নি।"));
      document.head.appendChild(script);
    });
    await offlineReady;
    return window.offlineCatalogue[file];
  }
  const response = await fetch("data/" + encodeURIComponent(file));
  if (!response.ok) throw new Error(file + " পাওয়া যায়নি।");
  return response.json();
}
