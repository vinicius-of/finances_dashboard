(() => {
  if (document.documentElement.dataset.archiveVentureReady === "true") {
    return;
  }

  document.documentElement.dataset.archiveVentureReady = "true";

  const MODAL_ID = "archiveVentureModal";
  const ENDPOINT = "/api/ventures";
  const TRIGGER_SELECTOR = "[data-archive-venture]";
  const CONFIRM_SELECTOR = "[data-action='archive']";
  const RELOAD_DELAY = 1200;
  const ERROR_MESSAGE = "Ocorreu um erro no servidor.";

  const modalElement = () => document.getElementById(MODAL_ID);
  const nameElement = () => document.getElementById("archiveVentureName");
  const confirmButton = () => modalElement()?.querySelector(CONFIRM_SELECTOR);

  const setBusy = (busy) => {
    const button = confirmButton();

    if (button) {
      button.disabled = busy;
    }
  };

  const open = (trigger) => {
    const modal = modalElement();
    const name = nameElement();

    if (!modal) {
      return;
    }

    modal.dataset.ventureId = trigger.dataset.ventureId ?? "";

    if (name) {
      name.textContent = trigger.dataset.ventureName ?? "";
    }

    bootstrap.Modal.getOrCreateInstance(modal).show();
  };

  const closeAndReload = (modal) => {
    bootstrap.Modal.getOrCreateInstance(modal).hide();
    window.setTimeout(() => window.location.reload(), RELOAD_DELAY);
  };

  const send = async () => {
    const modal = modalElement();

    if (!modal) {
      return;
    }

    setBusy(true);

    try {
      const response = await fetch(ENDPOINT, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ventureId: modal.dataset.ventureId }),
      });

      if (!response.ok) {
        window.AppToast.show({ variant: "danger", message: ERROR_MESSAGE });
        closeAndReload(modal);

        return;
      }

      window.AppToast.show({
        variant: "success",
        message: "Investimento arquivado com sucesso.",
      });
      closeAndReload(modal);
    } catch {
      window.AppToast.show({ variant: "danger", message: ERROR_MESSAGE });
      closeAndReload(modal);
    } finally {
      setBusy(false);
    }
  };

  document.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const trigger = target.closest(TRIGGER_SELECTOR);

    if (trigger) {
      event.preventDefault();
      open(trigger);

      return;
    }

    if (target.closest(CONFIRM_SELECTOR)) {
      event.preventDefault();
      send();
    }
  });

  modalElement()?.addEventListener("hidden.bs.modal", () => {
    const modal = modalElement();
    const name = nameElement();

    if (modal) {
      delete modal.dataset.ventureId;
    }

    if (name) {
      name.textContent = "";
    }
  });
})();
