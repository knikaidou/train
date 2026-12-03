const helmateStorage = (() => {
  const key = "helmate_train_1002";
  const patientStore = "patients";
  const format = "helmate-train-1002";

  function readState(storage) {
    return JSON.parse(storage.getItem(key) || "{}");
  }

  function writeState(storage, state) {
    storage.setItem(key, JSON.stringify(state));
  }

  function scopedStorage(storage) {
    return {
      get length() { return Object.keys(readState(storage)).length; },
      key(index) { return Object.keys(readState(storage))[index] ?? null; },
      getItem(name) {
        const state = readState(storage);
        return Object.hasOwn(state, name) ? state[name] : null;
      },
      setItem(name, value) {
        writeState(storage, { ...readState(storage), [name]: String(value) });
      },
      removeItem(name) {
        const state = readState(storage);
        delete state[name];
        writeState(storage, state);
      }
    };
  }

  function openPatients() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(key, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(patientStore, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error("利用者一覧を開けませんでした"));
    });
  }

  async function backup() {
    const db = await openPatients();
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction(patientStore).objectStore(patientStore).getAll();
        request.onsuccess = () => {
          try {
            resolve({ format, data: readState(window.localStorage), patients: request.result });
          } catch (error) {
            reject(error);
          }
        };
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }

  function validateBackup(bundle) {
    if (!bundle || bundle.format !== format || !bundle.data ||
        typeof bundle.data !== "object" || Array.isArray(bundle.data) ||
        !Object.values(bundle.data).every(value => typeof value === "string") ||
        !Array.isArray(bundle.patients)) {
      throw new Error("VER 1002のバックアップを選んでください");
    }
    const ids = new Set();
    for (const patient of bundle.patients) {
      if (!patient || typeof patient.id !== "string" || !/^\d{2}$/.test(patient.id) ||
          ids.has(patient.id) || !Object.values(patient).every(value => typeof value === "string")) {
        throw new Error("バックアップの利用者一覧に不正なデータがあります");
      }
      ids.add(patient.id);
    }
  }

  // Keep patient changes uncommitted until the browser accepts the corresponding local data.
  function updatePatientsAndState(db, updatePatients, updateState) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(patientStore, "readwrite");
      const store = transaction.objectStore(patientStore);
      const storage = window.localStorage;
      let previous;
      let written;
      let failed;
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => {
        try {
          if (written !== undefined && storage.getItem(key) === written) {
            if (previous === null) storage.removeItem(key);
            else storage.setItem(key, previous);
          }
        } catch (error) {
          reject(new Error("保存データを元に戻せませんでした"));
          return;
        }
        reject(failed || new Error("利用者データを保存できませんでした"));
      };
      try {
        updatePatients(store).onsuccess = () => {
          try {
            previous = storage.getItem(key);
            const next = JSON.stringify(updateState(JSON.parse(previous || "{}")));
            storage.setItem(key, next);
            written = next;
          } catch (error) {
            failed = new Error("記録を書き込めませんでした。保存容量を確認してください");
            transaction.abort();
          }
        };
      } catch (error) {
        failed = error;
        transaction.abort();
      }
    });
  }

  async function restore(bundle) {
    validateBackup(bundle);
    const db = await openPatients();
    try {
      await updatePatientsAndState(db, store => {
        let request = store.clear();
        for (const patient of bundle.patients) request = store.add(patient);
        return request;
      }, () => bundle.data);
    } finally {
      db.close();
    }
  }

  function deletePatient(db, patient) {
    return updatePatientsAndState(db, store => store.put(patient), state => {
      const id = String(Number(patient.id));
      if (state.karudata) {
        const charts = JSON.parse(state.karudata);
        delete charts[id];
        state.karudata = JSON.stringify(charts);
      }
      for (const prefix of ["karte_free_memo_html_", "karte_face_photo_data_",
                            "karte_face_photo_uri_", "karte_face_photo_name_"]) {
        delete state[prefix + id];
      }
      return state;
    });
  }

  return {
    local: scopedStorage(window.localStorage),
    session: scopedStorage(window.sessionStorage),
    patientStore, openPatients, backup, validateBackup, restore, deletePatient
  };
})();
