import {
  GoogleAuthProvider,
  auth,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  isConfigured,
  onAuthStateChanged,
  setDoc,
  signInWithPopup,
  signOut,
  serverTimestamp,
} from "./firebase.js";

document.addEventListener("DOMContentLoaded", () => {
  const message = document.querySelector(".setup-message");
  const panel = document.querySelector(".admin-page-panel");
  const status = document.querySelector(".admin-update-status");
  const emailForm = document.querySelector(".allow-email-form");
  const emailInput = document.querySelector("#allow-email");
  const emailList = document.querySelector(".allowed-email-list");
  const signOutButton = document.querySelector(".google-sign-out");
  let currentUser = null;

  if (!isConfigured) {
    message.textContent =
      "Firebaseの設定が必要です。SETUP.mdの手順に沿って設定してください。";
    return;
  }

  const googleProvider = new GoogleAuthProvider();

  const showSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      message.textContent = `Googleログインに失敗しました: ${error.message}`;
    }
  };

  const renderAllowedEmails = async () => {
    const snapshot = await getDocs(collection(db, "allowedEmails"));
    emailList.replaceChildren();

    snapshot.docs
      .sort((a, b) => a.id.localeCompare(b.id))
      .forEach((emailDoc) => {
        const item = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = emailDoc.id;
        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "削除";
        removeButton.addEventListener("click", async () => {
          try {
            await deleteDoc(doc(db, "allowedEmails", emailDoc.id));
            await renderAllowedEmails();
            status.textContent = `${emailDoc.id} を削除しました。`;
          } catch (error) {
            status.textContent = `削除できませんでした: ${error.message}`;
          }
        });
        item.append(label, removeButton);
        emailList.append(item);
      });
  };

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    panel.hidden = true;
    signOutButton.hidden = !user;
    if (!user) {
      const signInButton = document.createElement("button");
      signInButton.type = "button";
      signInButton.textContent = "Googleで管理者ログイン";
      signInButton.addEventListener("click", showSignIn);
      message.replaceChildren(signInButton);
      return;
    }

    if (!user.email) {
      message.textContent = "Googleアカウントのメールアドレスを確認できません。";
      return;
    }

    message.textContent = "管理者権限を確認しています…";
    try {
      const email = user.email.toLowerCase();
      const adminSnapshot = await getDoc(doc(db, "admins", email));
      if (!adminSnapshot.exists()) {
        message.textContent =
          `${user.email} は管理者ではありません。管理者に登録を依頼してください。`;
        return;
      }

      message.textContent = "";
      panel.hidden = false;
      panel.querySelector(".signed-in-email").textContent =
        `ログイン中: ${user.email}`;
      await renderAllowedEmails();
    } catch (error) {
      message.textContent = `管理者権限を確認できませんでした: ${error.message}`;
    }
  });

  emailForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUser || !currentUser.email || !emailForm.reportValidity()) {
      return;
    }

    const email = emailInput.value.trim().toLowerCase();
    try {
      await setDoc(doc(db, "allowedEmails", email), {
        email,
        addedBy: currentUser.email,
        addedAt: serverTimestamp(),
      });
      emailInput.value = "";
      status.textContent = `${email} を追加しました。`;
      await renderAllowedEmails();
    } catch (error) {
      status.textContent = `追加できませんでした: ${error.message}`;
    }
  });

  signOutButton.addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch (error) {
      status.textContent = `ログアウトできませんでした: ${error.message}`;
    }
  });
});
