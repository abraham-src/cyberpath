/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Sala que se está renderizando; la usan los componentes MDX como <Task>. */
    room?: import('./lib/content').Room;
  }
}
