//  URL de tu MockAPI donde está almacenada la API Key
const MOCK_API_URL = "https://690a3e301a446bb9cc21f17a.mockapi.io/api/v1/apiKeyOpenAI";

//  Referencias a los elementos HTML por su ID
const btnEvaluate = document.getElementById("btnEvaluate");
const btnClear = document.getElementById("btnClear");
const operationInput = document.getElementById("operationInput");
const statusMessage = document.getElementById("statusMessage");
const resultValue = document.getElementById("resultValue");
const resultLatex = document.getElementById("resultLatex");

// Evento: cuando el usuario hace clic en el botón "Evaluar"
btnEvaluate.addEventListener("click", async () => {
  //  Se obtiene el texto escrito en el input (la operación a evaluar)
  const operation = operationInput.value.trim();

  //  Si no hay operación, se muestra un mensaje de error y se detiene el proceso
  if (!operation) {
    statusMessage.textContent = "Escribe una operación primero.";
    statusMessage.classList.remove("text-muted");
    statusMessage.classList.add("text-danger");
    return; //  Se detiene aquí
  }

  //  Cambiar el estado visual a “consultando...”
  statusMessage.textContent = "Obteniendo API Key y consultando OpenAI...";
  statusMessage.classList.remove("text-danger");
  statusMessage.classList.add("text-muted");

  //  Mostrar mensajes de “Calculando…” mientras se obtiene respuesta
  resultValue.innerHTML = '<span class="text-muted">Calculando…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Calculando…</span>';

  try {
    // Obtener la API key desde MockAPI usando fetch con método GET
    const keyResponse = await fetch(MOCK_API_URL);

    // Si hubo error al obtener la API key, mostrar mensaje
    if (!keyResponse.ok) {
      throw new Error("No se pudo obtener la API key desde MockAPI.");
    }

    // Convertir la respuesta de MockAPI en formato JSON
    const keyData = await keyResponse.json();

    //  Obtener la primera API key del arreglo
    // (depende de cómo la guardaste, aquí asumimos que el campo se llama "apiKey")
    const OPENAI_API_KEY = keyData[0]?.apiKey;

    //  Si no existe la clave, mostrar error
    if (!OPENAI_API_KEY) {
      throw new Error("No se encontró la API key en MockAPI.");
    }

    //  Hacer la solicitud a la API de OpenAI para resolver la operación
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", // Método HTTP
      headers: {
        "Content-Type": "application/json", // Indicamos que el cuerpo será JSON
        Authorization: `Bearer ${OPENAI_API_KEY}`, // Se usa la clave obtenida
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini", // Modelo a utilizar
        input: `
          Eres una calculadora matemática.
          Debes evaluar la siguiente operación de manera precisa.

          Reglas IMPORTANTES:
          - Responde ÚNICAMENTE un JSON válido.
          - El JSON debe tener exactamente estos campos:
            {
              "resultado": number,
              "latex": string
            }
          - "resultado" es el valor numérico final de la operación.
          - "latex" es una expresión en LaTeX que muestre la operación y el resultado.
          - NO uses bloques de código, NO uses \`\`\`, NO pongas la palabra json.
          - Responde solo el JSON, sin texto adicional.

          Operación: ${operation}
        `,
        temperature: 0, // Sin aleatoriedad
      }),
    });

    //  Verificar si hubo error HTTP
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error HTTP:", response.status, errorText);
      throw new Error(`Error HTTP ${response.status}`);
    }

    //  Convertir la respuesta de OpenAI a JSON
    const data = await response.json();
    console.log("Respuesta completa de OpenAI:", data);

    // Intentar obtener el texto de salida
    let rawText = data.output_text;
    if (!rawText && data.output && data.output[0]?.content?.[0]?.text) {
      rawText = data.output[0].content[0].text;
    }

    if (!rawText) {
      throw new Error("No se encontró el texto de salida en la respuesta.");
    }

    console.log("Texto bruto de la IA:", rawText);

    //  Limpiar posibles bloques de código (```) si los hay
    rawText = rawText.trim();
    if (rawText.startsWith("```")) {
      const firstNewline = rawText.indexOf("\n");
      if (firstNewline !== -1) rawText = rawText.slice(firstNewline + 1);
      if (rawText.endsWith("```")) rawText = rawText.slice(0, -3);
      rawText = rawText.trim();
    }

    // Convertir el texto limpio a objeto JSON
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      console.error("No se pudo hacer JSON.parse(rawText):", rawText);
      throw new Error("La IA no regresó un JSON limpio/parseable. Revisa la consola.");
    }

    //  Extraer los campos "resultado" y "latex"
    const { resultado, latex } = parsed;

    // Validar que existan ambos campos
    if (resultado === undefined || typeof latex !== "string") {
      throw new Error("El JSON no contiene los campos 'resultado' y 'latex'.");
    }

    //Mostrar resultados en la interfaz
    resultValue.textContent = resultado;
    resultLatex.innerHTML = `$$${latex}$$`; // Render en formato LaTeX

    //  Actualizar MathJax para mostrar bien el formato matemático
    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise();
    }

    // Mostrar mensaje de éxito
    statusMessage.textContent = "Operación evaluada correctamente ✅";
    statusMessage.classList.remove("text-danger");
    statusMessage.classList.add("text-success");
  } catch (err) {
    // Si algo falla, mostrar mensaje de error
    console.error(err);
    statusMessage.textContent = "Ocurrió un error al consultar la API o procesar la respuesta.";
    statusMessage.classList.remove("text-success", "text-muted");
    statusMessage.classList.add("text-danger");
    resultValue.innerHTML = '<span class="text-muted">Sin resultado por error…</span>';
    resultLatex.innerHTML = '<span class="text-muted">Sin resultado por error…</span>';
  }
});

// Evento: limpiar todo cuando se hace clic en el botón "Limpiar"
btnClear.addEventListener("click", () => {
  // Vaciar el campo de entrada
  operationInput.value = "";
  // Borrar el mensaje de estado
  statusMessage.textContent = "";
  // Restaurar los textos por defecto
  resultValue.innerHTML = '<span class="text-muted">Sin resultado aún…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Sin resultado aún…</span>';
});
