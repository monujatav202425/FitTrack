import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders FitTrack login screen with email and Google options", async () => {
  render(<App />);
  expect(await screen.findByText(/Welcome back/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Login to FitTrack/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Continue with Google/i })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Facebook/i })).not.toBeInTheDocument();
});
