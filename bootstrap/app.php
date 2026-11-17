<?php

use App\Http\Middleware\EnsureAuthorizedSuperadmin;
use App\Http\Middleware\RoleMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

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
                try {
                    return Inertia::render('Error', [
                        'status' => $status,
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