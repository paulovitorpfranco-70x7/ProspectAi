import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LEAD_REPOSITORY } from '@application/lead';
import { appRoutes } from '../app.routes';
import { USE_CASE_PROVIDERS } from '../app.use-cases';
import { DemoApp } from './demo-app';
import { WHATSAPP_NOTICE } from './demo-contact-dispatcher';
import { DemoNotice } from './demo-notice';
import { DEMO_PROVIDERS } from './demo-providers';
import { INVENTED_NAMES } from './invented-data';

async function open(path: string): Promise<{ page: HTMLElement; settle: () => Promise<void> }> {
  const harness = await RouterTestingHarness.create(path);
  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    harness.detectChanges();
  };
  await settle();

  return { page: harness.routeNativeElement as HTMLElement, settle };
}

function click(page: HTMLElement, label: string, within = 'button'): void {
  const button = [...page.querySelectorAll<HTMLElement>(within)].find(
    (element) => element.textContent?.trim() === label,
  );

  if (button === undefined) {
    throw new Error(`Botão não encontrado: ${label}`);
  }
  button.click();
}

describe('Demonstração', () => {
  const openWindow = jest.spyOn(window, 'open').mockImplementation(() => null);
  const request = jest.fn();
  const sendRequest = jest.spyOn(XMLHttpRequest.prototype, 'send');

  beforeEach(() => {
    globalThis.fetch = request;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: jest.fn().mockResolvedValue(undefined) },
    });
    TestBed.configureTestingModule({
      providers: [provideRouter(appRoutes), ...DEMO_PROVIDERS, ...USE_CASE_PROVIDERS],
    });
  });

  afterEach(() => {
    expect(openWindow).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
    expect(sendRequest).not.toHaveBeenCalled();
  });

  it('should show every outcome of a search and refuse the same companies next time', async () => {
    const { page, settle } = await open('/');
    const search = async (): Promise<string[]> => {
      page.querySelector<HTMLButtonElement>('app-button button')?.click();
      await settle();
      return [...page.querySelectorAll('.result-card app-badge')].map(
        (badge) => badge.textContent?.trim() ?? '',
      );
    };

    page.querySelectorAll<HTMLButtonElement>('.sector-btn')[8]?.click();
    const city = page.querySelector<HTMLInputElement>('input');
    if (city !== null) {
      city.value = 'Niterói';
      city.dispatchEvent(new Event('input'));
    }

    expect(await search()).toEqual([
      'Adicionado',
      'Adicionado',
      'Adicionado',
      'Já tem site',
      'Adicionado',
      'Duplicado',
      'Adicionado',
      'Inválido',
    ]);
    expect(page.textContent).not.toMatch(/HAS_WEBSITE|DUPLICATE/);
    expect(await search()).not.toContain('Adicionado');
  });

  it('should confirm and undo a message without opening WhatsApp', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    const { page, settle } = await open('/fila');

    expect(page.querySelector('.outreach-card--error')).toBeNull();
    expect(page.querySelectorAll('#followups-title ~ div article')).toHaveLength(2);
    expect(page.textContent).toContain('1 enviados hoje');

    click(page, 'Copiar e abrir WhatsApp');
    await settle();
    expect(TestBed.inject(DemoNotice).text()).toBe(WHATSAPP_NOTICE);

    click(page, 'Confirmar envio');
    await settle();
    expect(page.textContent).toContain('2 enviados hoje');

    click(page, 'Desfazer');
    await settle();
    expect(page.textContent).toContain('1 enviados hoje');
  });

  it('should move, contact and remove a lead in the pipeline', async () => {
    const { page, settle } = await open('/pipeline');
    expect(page.textContent).toContain('Total: 10');

    click(page, 'WhatsApp');
    await settle();
    expect(TestBed.inject(DemoNotice).text()).toBe(WHATSAPP_NOTICE);

    click(page, 'Fechado');
    await settle();
    expect(page.textContent).toContain('Fechado: 2');

    click(page, 'Remover');
    await settle();
    expect(page.textContent).toContain('Total: 9');
  });

  it('should only use phones, e-mails and profiles that cannot exist', async () => {
    const leads = await TestBed.inject(LEAD_REPOSITORY).findAll();

    for (const lead of leads) {
      expect(lead.contactInfo.getPhone()?.getValue()).toMatch(/^210\d{8}$/);
      expect(lead.contactInfo.getEmail()?.getValue()).toMatch(/\.example$/);
      expect(lead.instagramHandle ?? '-').toContain('-');
      // Os exemplos do início não repetem o nome de uma empresa que a busca inventa
      expect(INVENTED_NAMES).not.toContain(lead.businessName.getValue().split(' ').at(-1));
    }
  });

  it('should say that the data is invented and keep Instagram closed', async () => {
    const fixture = TestBed.createComponent(DemoApp);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('as empresas são inventadas');

    const link = document.createElement('a');
    link.href = 'https://instagram.com/perfil-inventado';
    document.body.append(link);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    link.remove();

    expect(event.defaultPrevented).toBe(true);
    expect(TestBed.inject(DemoNotice).text()).toContain('Instagram');

    await TestBed.inject(Router).navigateByUrl('/fila');
    expect(TestBed.inject(DemoNotice).text()).toBeNull();
  });
});
