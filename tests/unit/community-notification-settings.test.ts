import { describe, expect, it } from "vitest";

import {
  createDefaultSettings,
} from "../../src/config/settingsConfig";

import {
  normalizeSettings,
} from "../../src/services/settingsService";

describe("Community notification settings", () => {
  it("01 - wszystkie powiadomienia domyslnie wlaczone", () => {
    const settings = createDefaultSettings();

    expect(
      Object.keys(settings.communityNotifications)
    ).toHaveLength(7);

    expect(
      Object.values(settings.communityNotifications)
        .every(value => value === true)
    ).toBe(true);
  });

  it("02 - starsze konto bez preferencji", () => {
    const settings = normalizeSettings({
      schemaVersion: 1,
      notifications: {
        enabled: false,
      },
    });

    expect(
      Object.values(settings.communityNotifications)
        .every(value => value === true)
    ).toBe(true);

    expect(settings.notifications.enabled).toBe(false);
  });

  it("03 - zachowanie wylaczonych powiadomien", () => {
    const settings = normalizeSettings({
      communityNotifications: {
        forum_vote: false,
        activity_reaction: false,
      },
    });

    expect(
      settings.communityNotifications.forum_vote
    ).toBe(false);

    expect(
      settings.communityNotifications.activity_reaction
    ).toBe(false);

    expect(
      settings.communityNotifications.friend_request
    ).toBe(true);
  });

  it("04 - odrzucenie nieprawidlowych typow", () => {
    const settings = normalizeSettings({
      communityNotifications: {
        friend_request: "false",
        forum_vote: 0,
        activity_comment: null,
      },
    });

    expect(
      settings.communityNotifications.friend_request
    ).toBe(true);

    expect(
      settings.communityNotifications.forum_vote
    ).toBe(true);

    expect(
      settings.communityNotifications.activity_comment
    ).toBe(true);
  });

  it("05 - ignorowanie nieznanych pol", () => {
    const settings = normalizeSettings({
      communityNotifications: {
        unknown_type: false,
      },
    });

    expect(
      settings.communityNotifications
    ).not.toHaveProperty("unknown_type");
  });

  it("06 - niezalezne kopie ustawien domyslnych", () => {
    const first = createDefaultSettings();
    const second = createDefaultSettings();

    first.communityNotifications.forum_vote = false;

    expect(
      second.communityNotifications.forum_vote
    ).toBe(true);
  });
});
