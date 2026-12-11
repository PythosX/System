/**
 * Adapts the project's existing Vercel-style (req, res) API handlers to
 * Netlify's modern Request -> Response function interface.
 * Keeping the original handlers means validation, authentication, database
 * operations, and response shapes remain shared between deployments.
 */
export async function invokeLegacyHandler(handler, requestLike) {
  const url = new URL(requestLike.url || 'https://internal.invalid/');
  const headers = requestLike.headers || {};
  const query = {};

  for (const [key, value] of url.searchParams.entries()) {
    if (Object.prototype.hasOwnProperty.call(query, key)) {
      query[key] = Array.isArray(query[key]) ? [...query[key], value] : [query[key], value];
    } else {
      query[key] = value;
    }
  }

  let statusCode = 200;
  let responseBody;
  let responseWasWritten = false;

  const req = {
    method: requestLike.method || 'GET',
    headers,
    body: requestLike.body ?? null,
    query,
  };

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      responseBody = payload;
      responseWasWritten = true;
      return this;
    },
  };

  try {
    await handler(req, res);
    if (!responseWasWritten) {
      responseBody = { error: 'The API handler did not return a response.' };
      statusCode = 500;
    }
  } catch (error) {
    console.error('Legacy API handler failed:', error);
    responseBody = { error: 'Internal server error.' };
    statusCode = 500;
  }

  return { statusCode, body: responseBody };
}

export function createNetlifyHandler(handler) {
  return async (request) => {
    let body = null;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const rawBody = await request.text();
      if (rawBody) {
        try {
          body = JSON.parse(rawBody);
        } catch {
          body = null;
        }
      }
    }

    const headers = Object.fromEntries(request.headers.entries());
    const result = await invokeLegacyHandler(handler, {
      method: request.method,
      headers,
      body,
      url: request.url,
    });

    return new Response(JSON.stringify(result.body), {
      status: result.statusCode,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  };
}
