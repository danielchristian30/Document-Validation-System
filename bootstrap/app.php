<?php

use App\Http\Middleware\EnsureAuthorizedSuperadmin;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
            \App\Http\Middleware\EnsureUserIsActive::class,
            \App\Http\Middleware\CheckBlockedIp::class,
        ]);

        $middleware->alias([
            'role' => RoleMiddleware::class,
            'superadmin.whitelist' => EnsureAuthorizedSuperadmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            $handledStatuses = config('app.debug')
                ? [401, 403, 404, 419, 429]
                : [401, 403, 404, 419, 429, 500, 501, 503];

            if (in_array($status, $handledStatuses, true)) {
                $customMessage = null;
                $safeMessageStatuses = [401, 403, 404, 419, 429];

                if ($exception instanceof HttpExceptionInterface && in_array($status, $safeMessageStatuses, true)) {
                    $rawMessage = trim($exception->getMessage());

                    // Abaikan pesan default bawaan Laravel/Symfony berbahasa Inggris
                    $ignoredDefaults = [
                        'Unauthorized',
                        'Unauthenticated.',
                        'Forbidden',
                        'This action is unauthorized.',
                        'Not Found',
                        'CSRF token mismatch.',
                        'Too Many Attempts.',
                    ];

                    // Abaikan pesan otomatis dari Route Model Binding & route tidak ditemukan
                    $isFrameworkAutoMessage =
                        str_starts_with($rawMessage, 'No query results for model') ||
                        (str_starts_with($rawMessage, 'The route ') && str_ends_with($rawMessage, ' could not be found.'));

                    if (
                        $rawMessage !== '' &&
                        ! in_array($rawMessage, $ignoredDefaults, true) &&
                        ! $isFrameworkAutoMessage
                    ) {
                        $customMessage = $rawMessage;
                    }
                }

                try {
                    return Inertia::render('Error', [
                        'status' => $status,
                        'message' => $customMessage,
                    ])
                        ->toResponse($request)
                        ->setStatusCode($status);
                } catch (Throwable) {
                    return $response;
                }
            }

            return $response;
        });
    })->create();