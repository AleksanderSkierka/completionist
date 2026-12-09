
import { useState } from "react";
import type { FormEvent } from "react";

import { Trophy, Mail, LockKeyhole, UserRound } from "lucide-react";
import { FirebaseError } from "firebase/app";

import { useAuth } from "../context/AuthContext";

function getErrorMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Nieprawidłowy e-mail lub hasło.";
      case "auth/email-already-in-use":
        return "Konto z tym adresem już istnieje.";
      case "auth/weak-password":
        return "Hasło jest zbyt krótkie.";
      case "auth/invalid-email":
        return "Nieprawidłowy adres e-mail.";
      case "auth/too-many-requests":
        return "Zbyt wiele prób. Spróbuj ponownie później.";
      case "auth/network-request-failed":
        return "Sprawdź połączenie z Internetem.";
      case "auth/operation-not-allowed":
        return "Logowanie e-mail nie jest włączone w Firebase.";
    }
  }

  if (
    error instanceof Error &&
    !(error instanceof FirebaseError)
  ) {
    return error.message;
  }

  return "Wystąpił błąd. Sprawdź konfigurację Firebase.";
}

export default function Login() {
  const { login, register } = useAuth();

  const [isRegister, setIsRegister] = useState(false);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (isRegister) {
        const name = nickname.trim();

        if (name.length < 1 || name.length > 40) {
          setError(
            "Nick musi zawierać od 1 do 40 znaków."
          );
          return;
        }

        await register(
          email.trim(),
          password,
          name
        );
      } else {
        await login(email.trim(), password);
      }
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Trophy size={40} />
        </div>

        <h1>COMPLETIONIST</h1>
        <span className="eyebrow">YOUR ROAD TO 100%</span>

        <h2>
          {isRegister ? "Utwórz konto" : "Zaloguj się"}
        </h2>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label htmlFor="nickname">
                Nick gracza
              </label>

              <div className="auth-input">
                <UserRound size={18} />

                <input
                  id="nickname"
                  type="text"
                  value={nickname}
                  onChange={(event) =>
                    setNickname(event.target.value)
                  }
                  placeholder="Twój nick"
                  autoComplete="nickname"
                  minLength={1}
                  maxLength={40}
                  disabled={busy}
                  required
                />
              </div>
            </>
          )}

          <label htmlFor="email">Adres e-mail</label>

          <div className="auth-input">
            <Mail size={18} />

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="twoj@email.pl"
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="password">Hasło</label>

          <div className="auth-input">
            <LockKeyhole size={18} />

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Minimum 6 znaków"
              autoComplete={
                isRegister
                  ? "new-password"
                  : "current-password"
              }
              minLength={6}
              required
            />
          </div>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="primary-button"
            disabled={busy}
          >
            {busy
              ? "Proszę czekać..."
              : isRegister
              ? "Zarejestruj się"
              : "Zaloguj się"}
          </button>
        </form>

        <button
          className="auth-switch"
          disabled={busy}
          onClick={() => {
            setIsRegister(!isRegister);
            setError("");
          }}
        >
          {isRegister
            ? "Masz już konto? Zaloguj się"
            : "Nie masz konta? Zarejestruj się"}
        </button>
      </div>
    </div>
  );
}
