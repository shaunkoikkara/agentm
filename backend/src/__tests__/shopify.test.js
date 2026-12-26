global.fetch = jest.fn();

const whatsappService = require('../services/whatsapp');

describe('WhatsApp Template Messaging', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.META_PERMANENT_SYSTEM_TOKEN = 'test_system_token';
  });

  test('sendTemplateMessage sends hello_world without components', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ messages: [{ id: 'wamid.123' }] })
    });

    const res = await whatsappService.sendTemplateMessage(
      '123456789',
      '919876543210',
      'hello_world',
      'en_US',
      [],
      'tenant_token'
    );

    expect(res.messages[0].id).toBe('wamid.123');
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('https://graph.facebook.com/v21.0/123456789/messages');
    const body = JSON.parse(options.body);
    expect(body).toEqual({
      messaging_product: 'whatsapp',
      to: '919876543210',
      type: 'template',
      template: {
        name: 'hello_world',
        language: { code: 'en_US' }
      }
    });
  });

  test('sendTemplateMessage includes components when provided', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ messages: [{ id: 'wamid.456' }] })
    });

    const components = [
      { type: 'body', parameters: [{ type: 'text', text: 'Alan' }] }
    ];

    await whatsappService.sendTemplateMessage(
      '123456789',
      '919876543210',
      'order_confirmation',
      'en',
      components
    );

    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.template.components).toEqual(components);
  });
});
