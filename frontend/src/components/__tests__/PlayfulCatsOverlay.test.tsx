import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlayfulCatsOverlay } from "@/components/PlayfulCatsOverlay";

describe("PlayfulCatsOverlay", () => {
  it("renderiza a faixa fixa na base sem bloquear interações nem leitores de tela", () => {
    render(<PlayfulCatsOverlay />);

    const overlay = screen.getByTestId("playful-cats-overlay");
    expect(overlay).toBeInTheDocument();
    expect(overlay).toHaveAttribute("aria-hidden", "true");
    expect(overlay).toHaveClass(
      "fixed",
      "bottom-0",
      "inset-x-0",
      "pointer-events-none",
      "overflow-hidden",
      "h-14"
    );
  });

  it("renderiza os dois gatinhos estilizados e a bolinha luminosa âmbar em SVG", () => {
    render(<PlayfulCatsOverlay />);

    const walkingCat = screen.getByTestId("walking-cat");
    const sittingCat = screen.getByTestId("sitting-cat");
    const amberBall = screen.getByTestId("amber-ball");

    expect(walkingCat).toHaveClass("cat-patrol-track");
    expect(walkingCat.querySelector("svg")).toHaveClass("cat-walk-bob");

    expect(sittingCat.querySelector("svg")).toHaveClass("cat-sit-hop");
    expect(amberBall).toHaveClass("amber-ball-bounce");
    expect(amberBall.querySelector("svg")).toBeInTheDocument();
  });
});
