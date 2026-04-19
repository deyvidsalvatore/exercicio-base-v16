import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { AppModule } from './app/app.module';

(function setupTestBridge() {
  const RESULT_PREFIX = '__TEST_RESULT__';
  let pollingInterval: any = null;
  let lastResult = '';

  function extractStatus(text: string): 'PASS' | 'FAIL' | null {
    if (text.includes(`${RESULT_PREFIX}PASS__`)) return 'PASS';
    if (text.includes(`${RESULT_PREFIX}FAIL__`)) return 'FAIL';
    return null;
  }

  function stopPolling() {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
      console.log('[Bridge] Polling finalizado.');
    }
  }

  function startPolling() {
    if (pollingInterval) return;

    console.log('[Bridge] Iniciando polling...');
    lastResult = '';

    pollingInterval = setInterval(async () => {
      try {
        const resResult = await fetch(
          '/assets/test-result.txt?cache=' + Date.now(),
        );
        if (!resResult.ok) return;

        const textResult = await resResult.text();

        if (!textResult.includes(RESULT_PREFIX) || textResult === lastResult) {
          return;
        }

        lastResult = textResult;
        const status = extractStatus(textResult);

        if (status) {
          const resOutput = await fetch(
            '/assets/test-output.txt?cache=' + Date.now(),
          );
          const textOutput = resOutput.ok
            ? await resOutput.text()
            : 'Logs indisponíveis.';

          window.parent.parent.postMessage(
            {
              type: 'TEST_RESULT',
              status: status,
              output: textOutput,
            },
            '*',
          );

          stopPolling();
        }
      } catch (err) {

      }
    }, 500);
  }

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'START_POLLING') {
      startPolling();
    }
  });

  console.log('[Bridge] Test Bridge configurada e aguardando gatilho.');
})();

platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));
