import "dotenv/config";

import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import {
  initializeApp,
  cert,
} from "firebase-admin/app";

import {
  getAuth,
} from "firebase-admin/auth";

import {
  readFileSync,
} from "node:fs";

import {
  resolve,
} from "node:path";

import {
  SteamError,
  validateAppId,
  validateSteamId,
  getSteamGameData,
  resolveSteamProfile,
} from "./steam.mjs";

/* KONFIGURACJA */

const PORT = Number(
  process.env.PORT || 3001
);

const allowedUid =
  process.env.ALLOWED_FIREBASE_UID?.trim();

if (!process.env.STEAM_API_KEY) {
  throw new Error(
    "Brak STEAM_API_KEY w server/.env."
  );
}

if (!allowedUid) {
  throw new Error(
    "Brak ALLOWED_FIREBASE_UID w server/.env."
  );
}

const serviceAccountPath = resolve(
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    "./serviceAccountKey.json"
);

const serviceAccount = JSON.parse(
  readFileSync(
    serviceAccountPath,
    "utf8"
  )
);

initializeApp({
  credential: cert(serviceAccount),
});

const firebaseAuth = getAuth();

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  express.json({
    limit: "16kb",
  })
);

/* LIMIT ZAPYTAŃ */

app.use(
  "/api/steam",

  rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
      error:
        "Zbyt wiele zapytań. Spróbuj ponownie za minutę.",
    },
  })
);

/* AUTORYZACJA FIREBASE */

async function requireAuth(
  req,
  res,
  next
) {
  const authorization =
    req.headers.authorization || "";

  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      error:
        "Musisz zalogować się do Completionist.",
    });
  }

  const token =
    authorization.slice(7).trim();

  try {
    const decoded =
      await firebaseAuth.verifyIdToken(
        token,
        true
      );

    if (decoded.uid !== allowedUid) {
      return res.status(403).json({
        error:
          "Nie masz dostępu do integracji Steam.",
      });
    }

    req.firebaseUser = decoded;

    next();
  } catch {
    return res.status(401).json({
      error:
        "Sesja jest nieprawidłowa lub wygasła.",
    });
  }
}

/* HEALTH CHECK */

app.get(
  "/api/health",
  (_req, res) => {
    res.json({
      status: "ok",
      service: "completionist-server",
    });
  }
);

/* POBIERANIE OSIĄGNIĘĆ */

app.get(
  "/api/steam/games/:appId/achievements",

  requireAuth,

  async (req, res, next) => {
    try {
      const appId = validateAppId(
        req.params.appId
      );

      const language =
        req.query.language === "english"
          ? "english"
          : "polish";

      const includeProgress =
        req.query.includeProgress === "true";

      const steamId = includeProgress
        ? validateSteamId(req.query.steamId)
        : undefined;

      const data = await getSteamGameData({
        appId,
        steamId,
        language,
        includeProgress,
      });

      res.set(
        "Cache-Control",
        "private, no-store"
      );

      res.json(data);
    } catch (error) {
      next(error);
    }
  }
);

/* ROZPOZNAWANIE PROFILU */

app.post(
  "/api/steam/resolve-profile",

  requireAuth,

  async (req, res, next) => {
    try {
      const profile = req.body?.profile;

      if (
        typeof profile !== "string" ||
        profile.length > 500
      ) {
        throw new SteamError(
          "Nieprawidłowy profil Steam.",
          400
        );
      }

      const result =
        await resolveSteamProfile(profile);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

/* OBSŁUGA BŁĘDÓW */

app.use(
  (error, _req, res, _next) => {
    if (error instanceof SteamError) {
      return res.status(
        error.status
      ).json({
        error: error.message,
      });
    }

    if (
      error.type === "entity.parse.failed"
    ) {
      return res.status(400).json({
        error:
          "Nieprawidłowa zawartość JSON.",
      });
    }

    if (
      error.type === "entity.too.large"
    ) {
      return res.status(413).json({
        error:
          "Zapytanie jest zbyt duże.",
      });
    }

    // Nie logujemy pełnych zapytań do Steam,
    // ponieważ mogłyby zawierać klucz API.

    console.error(
      "Błąd backendu:",
      error.name || "UnknownError"
    );

    res.status(500).json({
      error:
        "Wystąpił wewnętrzny błąd serwera.",
    });
  }
);

app.listen(
  PORT,
  "127.0.0.1",
  () => {
    console.log(
      `Completionist API: http://localhost:${PORT}`
    );

    console.log(
      "Steam API skonfigurowane."
    );

    console.log(
      "Firebase Admin SDK gotowe."
    );
  }
);