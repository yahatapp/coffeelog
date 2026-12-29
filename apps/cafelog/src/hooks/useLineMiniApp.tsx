import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import liff from "@line/liff";
import type { Liff } from "@line/liff";
import { api, setApiToken } from "@/lib/api";

interface BackendProfile {
  lineUserId: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

type LineProfile = Awaited<ReturnType<Liff["getProfile"]>>;

class BackendInitError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BackendInitError";
  }
}

const PREVIEW_DISPLAY_NAME = "検証ユーザー";

// モジュールレベルで初期化Promiseを管理して、React 18/19 StrictModeの二重初期化を防ぐ
let liffInitPromise: Promise<void> | null = null;
let backendInitPromise: Promise<BackendProfile> | null = null;

interface LineMiniAppContextType {
  liff: Liff | null;
  isLoggedIn: boolean;
  profile: LineProfile | null;
  backendProfile: BackendProfile | null;
  error: string | null;
  isLoading: boolean;
  relogin: () => void;
}

const LineMiniAppContext = createContext<LineMiniAppContextType>({
  liff: null,
  isLoggedIn: false,
  profile: null,
  backendProfile: null,
  error: null,
  isLoading: true,
  relogin: () => {},
});

const getBackendInitErrorMessage = (err: unknown): string => {
  if (err instanceof BackendInitError && err.status === 401) {
    return "セッションの有効期限が切れました。もう一度ログインしてください。";
  }
  if (err instanceof BackendInitError && err.status === 403) {
    return "アクセス権限がありません。許可されたLINEアカウントでログインしてください。";
  }
  return "セッションの初期化に失敗しました。通信状況を確認し、再度お試しください。";
};

export const LineMiniAppProvider = ({ children }: { children: ReactNode }) => {
  const [liffState, setLiffState] = useState<Liff | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [profile, setProfile] = useState<LineProfile | null>(null);
  const [backendProfile, setBackendProfile] = useState<BackendProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const relogin = () => {
    // URLから古い認可パラメータを除去してクリーンなURLにする
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);

    // LIFFブラウザ内では liff.login() / liff.logout() はサポート対象外のため再読み込みする
    if (liffState && !liffState.isInClient()) {
      if (liffState.isLoggedIn()) {
        liffState.logout();
      }
      liffState.login();
    } else {
      window.location.href = cleanUrl;
    }
  };

  useEffect(() => {
    const initLineMiniApp = async () => {
      try {
        if (import.meta.env.VITE_PREVIEW_AUTH_BYPASS === "true") {
          setApiToken(null);
          if (!backendInitPromise) {
            backendInitPromise = (async () => {
              const res = await api.api.auth.init.$post({
                json: {
                  displayName: PREVIEW_DISPLAY_NAME,
                  avatarUrl: null,
                },
              });
              if (!res.ok) {
                const errorText = await res.text();
                throw new BackendInitError(res.status, errorText);
              }
              const data = await res.json();
              return data.profile as BackendProfile;
            })();
          }

          try {
            const profileData = await backendInitPromise;
            setIsLoggedIn(true);
            setBackendProfile(profileData);
            setProfile({
              userId: profileData.lineUserId,
              displayName: profileData.displayName,
              pictureUrl: profileData.avatarUrl ?? undefined,
            });
          } catch (err: unknown) {
            backendInitPromise = null; // Allow retry on failure
            console.error("Backend init failed", err);
            setError(getBackendInitErrorMessage(err));
          }
          return;
        }

        const liffId = import.meta.env.VITE_LINE_MINI_APP_LIFF_ID?.trim() || "";
        if (!liffId) {
          setError("LINEミニアプリのLIFF IDが設定されていません。");
          return;
        }

        // すでに実行中の初期化処理があればそれを待つ
        if (!liffInitPromise) {
          liffInitPromise = liff.init({
            liffId,
            withLoginOnExternalBrowser: true,
          });
        }
        await liffInitPromise;
        setLiffState(liff);

        if (!liff.isLoggedIn()) {
          setIsLoggedIn(false);
          setError("セッションの有効期限が切れました。もう一度ログインしてください。");
          return;
        }

        setIsLoggedIn(true);

        // URLパラメータに code や state が残っている場合、初期化成功後に速やかに除去する
        if (
          typeof window !== "undefined" &&
          (window.location.search.includes("code=") || window.location.search.includes("state="))
        ) {
          const cleanUrl = window.location.origin + window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);
        }

        // Get ID Token for backend auth
        const idToken = liff.getIDToken();
        if (!idToken) {
          setError("セッションの有効期限が切れました。もう一度ログインしてください。");
          return;
        }

        // 「チャネル同意の簡略化」環境で profile スコープが未付与でもIDトークン情報へフォールバックする
        let userProfile: LineProfile;
        try {
          userProfile = await liff.getProfile();
        } catch (profileErr: unknown) {
          console.warn("Failed to load LINE profile; falling back to ID token claims", profileErr);
          const decoded = liff.getDecodedIDToken();
          userProfile = {
            userId: decoded?.sub ?? "",
            displayName: decoded?.name ?? "LINEユーザー",
            pictureUrl: decoded?.picture,
          };
        }
        setProfile(userProfile);

        setApiToken(idToken);

        // Initialize backend profile (deduplicated)
        if (!backendInitPromise) {
          backendInitPromise = (async () => {
            const res = await api.api.auth.init.$post({
              json: {
                displayName: userProfile.displayName,
                avatarUrl: userProfile.pictureUrl,
              },
            });
            if (!res.ok) {
              const errorText = await res.text();
              throw new BackendInitError(res.status, errorText);
            }
            const data = await res.json();
            return data.profile as BackendProfile;
          })();
        }

        try {
          const profileData = await backendInitPromise;
          setBackendProfile(profileData);
        } catch (err: unknown) {
          backendInitPromise = null; // Allow retry on failure
          console.error("Backend init failed", err);
          setError(getBackendInitErrorMessage(err));
        }
      } catch (err: unknown) {
        console.error("LINE MINI App init error", err);
        setError(err instanceof Error ? err.message : "LINEミニアプリの初期化に失敗しました。");
      } finally {
        setIsLoading(false);
      }
    };

    void initLineMiniApp();
  }, []);

  return (
    <LineMiniAppContext
      value={{
        liff: liffState,
        isLoggedIn,
        profile,
        backendProfile,
        error,
        relogin,
        isLoading,
      }}
    >
      {children}
    </LineMiniAppContext>
  );
};

export const useLineMiniApp = () => useContext(LineMiniAppContext);
