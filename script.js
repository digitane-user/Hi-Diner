import {
  GoogleAuthProvider,
  auth,
  db,
  doc,
  getDoc,
  isConfigured,
  onAuthStateChanged,
  onSnapshot,
  serverTimestamp,
  setDoc,
  signInWithPopup,
  signOut,
} from "./firebase.js";

document.addEventListener("DOMContentLoaded", () => {
  const heading = document.querySelector(".time h3");
  if (!heading) {
    return;
  }

  const waitInfo = document.createElement("section");
  waitInfo.className = "wait-info";
  waitInfo.setAttribute("aria-label", "待ち時間の情報");
  waitInfo.innerHTML = `
    <p class="wait-info__label">待ち時間の目安（1人あたり10分）</p>
    <p class="wait-info__value" aria-live="polite">読み込み中…</p>
    <p class="wait-info__label">現在の待ち人数</p>
    <p class="wait-info__count" aria-live="polite">読み込み中…</p>
    <p class="wait-info__status" role="status" aria-live="polite"></p>
    <button class="google-sign-in" type="button" hidden>Googleでログイン</button>
    <p class="signed-in-email" hidden></p>
    <button class="google-sign-out" type="button" hidden>ログアウト</button>
    <div class="wait-admin-panel" hidden>
      <form class="wait-count-form">
        <label for="waiting-count">待ち人数を変更</label>
        <div class="wait-count-controls">
          <input id="waiting-count" name="count" type="number" min="0"
            max="10000" step="1" required>
          <span>人</span>
          <button type="submit">変更を保存</button>
        </div>
      </form>
      <a class="admin-settings-link" href="admin.html" hidden>
        許可メールを管理
      </a>
    </div>
  `;
  heading.insertAdjacentElement("afterend", waitInfo);

  const waitValue = waitInfo.querySelector(".wait-info__value");
  const waitCount = waitInfo.querySelector(".wait-info__count");
  const status = waitInfo.querySelector(".wait-info__status");
  const signInButton = waitInfo.querySelector(".google-sign-in");
  const adminPanel = waitInfo.querySelector(".wait-admin-panel");
  const signedInEmail = waitInfo.querySelector(".signed-in-email");
  const signOutButton = waitInfo.querySelector(".google-sign-out");
  const countInput = waitInfo.querySelector("#waiting-count");
  const countForm = waitInfo.querySelector(".wait-count-form");
  const adminSettingsLink = waitInfo.querySelector(".admin-settings-link");

  if (!isConfigured) {
    waitValue.textContent = "未設定";
    waitCount.textContent = "未設定";
    status.textContent =
      "Firebaseの設定が必要です。SETUP.mdの手順に沿って設定してください。";
    return;
  }

  const provider = new GoogleAuthProvider();
  signInButton.hidden = false;
  signInButton.addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      status.textContent = `Googleログインに失敗しました: ${error.message}`;
    }
  });

  onSnapshot(
    doc(db, "settings", "waiting"),
    (snapshot) => {
      if (!snapshot.exists()) {
        waitValue.textContent = "未設定";
        waitCount.textContent = "未設定";
        return;
      }

      const count = snapshot.data().waitingCount;
      if (!Number.isSafeInteger(count) || count < 0 || count > 10000) {
        status.textContent = "待ち人数のデータが正しくありません。";
        return;
      }

      waitCount.textContent = `${count}人`;
      waitValue.textContent = `約${count * 10}分`;
      countInput.value = String(count);
    },
    (error) => {
      status.textContent = `待ち時間を読み込めませんでした: ${error.message}`;
    },
  );

  onAuthStateChanged(auth, async (user) => {
    adminPanel.hidden = true;
    signInButton.hidden = Boolean(user);
    signOutButton.hidden = !user;
    signedInEmail.hidden = !user;
    adminSettingsLink.hidden = true;

    if (!user) {
      signedInEmail.textContent = "";
      status.textContent = "";
      return;
    }

    signedInEmail.textContent = `ログイン中: ${user.email || "メール未確認"}`;
    if (!user.email) {
      status.textContent = "Googleアカウントのメールアドレスを確認できません。";
      return;
    }

    try {
      const email = user.email.toLowerCase();
      const allowedSnapshot = await getDoc(doc(db, "allowedEmails", email));
      if (!allowedSnapshot.exists()) {
        status.textContent = `${user.email} は待ち人数の変更を許可されていません。`;
        return;
      }

      status.textContent = "";
      adminPanel.hidden = false;
      const adminSnapshot = await getDoc(doc(db, "admins", email));
      adminSettingsLink.hidden = !adminSnapshot.exists();
    } catch (error) {
      status.textContent = `アカウントを確認できませんでした: ${error.message}`;
    }
  });

  countForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const count = countInput.valueAsNumber;
    if (!Number.isSafeInteger(count) || count < 0 || count > 10000) {
      status.textContent = "0〜10,000の整数を入力してください。";
      return;
    }

    const user = auth.currentUser;
    if (!user || !user.email) {
      status.textContent = "変更するにはGoogleログインが必要です。";
      return;
    }

    try {
      await setDoc(doc(db, "settings", "waiting"), {
        waitingCount: count,
        updatedAt: serverTimestamp(),
        updatedBy: user.email,
      });
      status.textContent = "待ち人数を更新しました。";
    } catch (error) {
      status.textContent = `待ち人数を保存できませんでした: ${error.message}`;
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
