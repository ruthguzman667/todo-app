import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import '@testing-library/jest-dom'
import App from "./App";
import { beforeEach } from "vitest";

describe("App", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("renderiza el titulo y el input", () => {
    render(<App />);
    expect(screen.getByText(/Lista de tareas/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Escribí una tarea/i)).toBeInTheDocument();
  });

  test("agrega una tarea", async () => {
    render(<App />);
    const input = screen.getByPlaceholderText(/Escribí una tarea/i);
    const button = screen.getByRole("button", { name: /Agregar/i });

    await userEvent.type(input, "Aprender React");
    fireEvent.click(button);

    expect(screen.getByText("Aprender React")).toBeInTheDocument();
  });

  test("elimina una tarea", async () => {
    render(<App />);
    const input = screen.getByPlaceholderText(/Escribí una tarea/i);
    const button = screen.getByRole("button", { name: /Agregar/i });

    await userEvent.type(input, "Tarea a borrar");
    fireEvent.click(button);

    const deleteButton = screen.getByRole("button", {name: /Eliminar tarea/i });
    fireEvent.click(deleteButton);

    expect(screen.queryByText("Tarea a borrar")).not.toBeInTheDocument();
  });
});

test("persiste las  tareas en localStorage", async () => {
  //Renderizamos y agregamos una tarea
  const { unmount } = render(<App />);
  const input = screen.getByPlaceholderText(/Escribí una tarea/i);
  const button = screen.getByRole("button", { name: /Agregar/i });

  await userEvent.type(input, "Tarea persistente");
  fireEvent.click(button);

  //Desmontamos la app(simula cerrar/reiniciar)
  unmount();

  //volvemos a renderizar
  render(<App />);

  //La tarea deberia seguir apareciendo
  expect(screen.getByText("Tarea persistente")).toBeInTheDocument();
});
