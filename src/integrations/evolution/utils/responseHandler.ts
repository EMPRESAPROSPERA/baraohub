/**
 * Utilitários para tratamento seguro de respostas HTTP
 * Previne erros de "Unexpected token '<'" quando APIs retornam HTML em vez de JSON
 */

/**
 * Verifica se a resposta é JSON antes de fazer parse
 */
export async function safeJsonParse<T = unknown>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!isJson) {
    const textResponse = await response.text();
    const preview = textResponse.substring(0, 200);
    
    // Se parece HTML (começa com <)
    if (textResponse.trim().startsWith('<')) {
      throw new Error(
        `Resposta não é JSON (parece HTML). Status: ${response.status} ${response.statusText}\n` +
        `Content-Type: ${contentType}\n` +
        `Preview: ${preview}`
      );
    }
    
    throw new Error(
      `Resposta não é JSON. Content-Type: ${contentType}\n` +
      `Preview: ${preview}`
    );
  }

  try {
    return await response.json();
  } catch (parseError) {
    const textResponse = await response.text();
    throw new Error(
      `Erro ao fazer parse JSON. Status: ${response.status}\n` +
      `Content-Type: ${contentType}\n` +
      `Preview: ${textResponse.substring(0, 200)}`
    );
  }
}

/**
 * Trata erros de resposta HTTP de forma segura
 */
export async function handleErrorResponse(response: Response): Promise<string> {
  const contentType = response.headers.get('content-type') || '';
  
  try {
    if (contentType.includes('application/json')) {
      const errorJson = await response.json();
      return JSON.stringify(errorJson, null, 2);
    } else {
      const errorText = await response.text();
      // Se parece HTML, retornar apenas preview
      if (errorText.trim().startsWith('<')) {
        return `HTML Error Page (${response.status}): ${errorText.substring(0, 300)}`;
      }
      return errorText;
    }
  } catch {
    return `Erro desconhecido (Status: ${response.status})`;
  }
}

