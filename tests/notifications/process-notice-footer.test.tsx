// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { notification } from "antd";
import { afterEach, describe, expect, it, vi } from "vitest";

import { processNotice } from "../../src/notifications/model/process-notice";
import { useProcessNoticeHost } from "../../src/notifications/ui/use-process-notice-host";

afterEach(cleanup);

function Host({ onNavigate }: { onNavigate: (href: string) => void }) {
  const [api, holder] = notification.useNotification({ placement: "bottomRight", stack: false });
  useProcessNoticeHost(api, { onNavigate });
  return holder;
}

describe("process notice footer", () => {
  it("keeps a desktop notice and its two actions in the same stack as task notices", async () => {
    const onNavigate = vi.fn();
    const onEnd = vi.fn();
    const task = { canClose: true, busy: true, durationSec: null };
    const desktop = {
      key: "remote-desktop:session-id",
      title: "Remote desktop",
      description: "lab-minion",
      canClose: false,
      durationSec: null,
      footer: {
        action: { label: "Return to session", href: "/minion?tab=remote-desktop" },
        secondaryAction: { label: "End session", danger: true, onClick: onEnd },
      },
    };
    render(<Host onNavigate={onNavigate} />);

    act(() => {
      processNotice.upsert({ ...task, key: "inventory", title: "Inventory collection" });
      processNotice.upsert({ ...task, key: "grains", title: "Refresh grains" });
      processNotice.upsert(desktop);
    });

    const end = await screen.findByRole("button", { name: "End session" });
    const stack = end.closest(".ant-notification-bottomRight") as HTMLElement;
    expect(within(stack).getByText("Inventory collection")).toBeTruthy();
    expect(within(stack).getByText("Refresh grains")).toBeTruthy();
    expect(end.closest(".ant-notification-notice")?.querySelector(".ant-notification-notice-close"))
      .toBeNull();

    fireEvent.click(within(stack).getByRole("button", { name: "Return to session" }));
    expect(onNavigate).toHaveBeenCalledWith("/minion?tab=remote-desktop");

    const onEndUpdated = vi.fn(() => processNotice.remove(desktop.key));
    act(() => processNotice.upsert({
      ...desktop,
      footer: {
        ...desktop.footer,
        secondaryAction: { ...desktop.footer.secondaryAction, onClick: onEndUpdated },
      },
    }));
    fireEvent.click(end);
    expect(onEnd).not.toHaveBeenCalled();
    expect(onEndUpdated).toHaveBeenCalledOnce();
    await waitFor(() => expect(within(stack).queryByText("Remote desktop")).toBeNull());
    expect(within(stack).getByText("Inventory collection")).toBeTruthy();
    expect(within(stack).getByText("Refresh grains")).toBeTruthy();

    act(() => processNotice.upsert(desktop));
    expect(await within(stack).findByRole("button", { name: "End session" })).toBeTruthy();
    expect(within(stack).getAllByText("Remote desktop")).toHaveLength(1);
  });
});
