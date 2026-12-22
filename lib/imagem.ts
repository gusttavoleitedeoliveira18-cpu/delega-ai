"use client";

/** Imagem de exemplo, para a demonstração (arquivo em public/). */
export const IMAGEM_EXEMPLO = "/exemplo-comprovante.svg";

const LADO_MAXIMO = 800;
const QUALIDADE = 0.7;
const TAMANHO_MAXIMO_ENVIO = 10 * 1024 * 1024;

/**
 * Reduz a foto enviada (máx. 800 px no maior lado, JPEG 70%) e devolve um data URL.
 * Assim cada imagem ocupa poucas dezenas de KB no localStorage do navegador.
 */
export async function reduzirImagem(arquivo: File): Promise<string> {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem (JPG, PNG ou WEBP).");
  if (arquivo.size > TAMANHO_MAXIMO_ENVIO) throw new Error("A imagem pode ter no máximo 10 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(arquivo);
  } catch {
    throw new Error("Não foi possível ler esta imagem. Tente outra.");
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível processar a imagem.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", QUALIDADE);
}
