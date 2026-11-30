#include <ApplicationServices/ApplicationServices.h>
#include <CoreGraphics/CoreGraphics.h>
#include <IOKit/IOKitLib.h>
#include <IOKit/hidsystem/IOHIDLib.h>
#include <IOKit/hidsystem/IOHIDParameter.h>
#include <signal.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define CAPS_LOCK_MODIFIER 1

static io_connect_t g_conn = MACH_PORT_NULL;
static bool g_initial_caps = false;
static bool g_has_initial = false;
static volatile sig_atomic_t g_cancelled = 0;

static void handle_signal(int sig) {
    (void)sig;
    g_cancelled = 1;
}

static void sleep_ms(int ms) {
    int remaining = ms;
    while (remaining > 0 && !g_cancelled) {
        int chunk = remaining > 25 ? 25 : remaining;
        usleep((useconds_t)chunk * 1000);
        remaining -= chunk;
    }
}

static int open_hid_connection(io_connect_t *out_conn) {
    if (!AXIsProcessTrusted()) {
        fprintf(stderr, "accessibility_permission_required\n");
        return 2;
    }

    io_service_t service = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("IOHIDSystem"));
    if (!service) {
        fprintf(stderr, "caps_control_unavailable\n");
        return 3;
    }

    kern_return_t kr = IOServiceOpen(service, mach_task_self(), kIOHIDParamConnectType, out_conn);
    IOObjectRelease(service);
    if (kr != KERN_SUCCESS || *out_conn == MACH_PORT_NULL) {
        fprintf(stderr, "caps_control_unavailable\n");
        return 3;
    }

    return 0;
}

static int get_caps(io_connect_t conn, bool *out_enabled) {
    kern_return_t kr = IOHIDGetModifierLockState(conn, CAPS_LOCK_MODIFIER, out_enabled);
    if (kr != KERN_SUCCESS) {
        fprintf(stderr, "keyboard_state_unavailable\n");
        return 4;
    }
    return 0;
}

static int set_caps(io_connect_t conn, bool enabled) {
    kern_return_t kr = IOHIDSetModifierLockState(conn, CAPS_LOCK_MODIFIER, enabled);
    if (kr != KERN_SUCCESS) {
        fprintf(stderr, "caps_input_rejected\n");
        return 5;
    }
    for (int i = 0; i < 30; i++) {
        bool current = false;
        if (get_caps(conn, &current) == 0 && current == enabled) {
            return 0;
        }
        usleep(10000);
    }
    return 0;
}

static bool modifiers_held(void) {
    CGEventFlags flags = CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState);
    CGEventFlags mask = kCGEventFlagMaskControl | kCGEventFlagMaskAlternate | kCGEventFlagMaskShift | kCGEventFlagMaskCommand;
    return (flags & mask) != 0;
}

static void cleanup(void) {
    if (g_conn != MACH_PORT_NULL) {
        if (g_has_initial) {
            IOHIDSetModifierLockState(g_conn, CAPS_LOCK_MODIFIER, g_initial_caps);
        }
        IOServiceClose(g_conn);
        g_conn = MACH_PORT_NULL;
    }
}

int main(int argc, char **argv) {
    if (argc < 2) {
        fprintf(stderr, "usage: caps-led <get|set <0|1>|pulse <pattern>>\n");
        return 1;
    }

    signal(SIGINT, handle_signal);
    signal(SIGTERM, handle_signal);

    int rc = open_hid_connection(&g_conn);
    if (rc != 0) {
        return rc;
    }

    if (strcmp(argv[1], "get") == 0) {
        bool enabled = false;
        rc = get_caps(g_conn, &enabled);
        if (rc == 0) {
            printf("%d\n", enabled ? 1 : 0);
        }
        cleanup();
        return rc;
    }

    if (strcmp(argv[1], "set") == 0 && argc >= 3) {
        bool enabled = strcmp(argv[2], "1") == 0 || strcmp(argv[2], "true") == 0;
        rc = set_caps(g_conn, enabled);
        IOServiceClose(g_conn);
        g_conn = MACH_PORT_NULL;
        return rc;
    }

    if (strcmp(argv[1], "pulse") == 0 && argc >= 3) {
        const char *spec = argv[2];
        bool is_long = false;
        if (strncmp(spec, "long:", 5) == 0) {
            is_long = true;
            spec += 5;
        }

        int on_ms = is_long ? 450 : 110;
        int off_ms = is_long ? 120 : 110;

        for (int i = 0; i < 200 && !g_cancelled; i++) {
            if (!modifiers_held()) {
                break;
            }
            usleep(20000);
        }

        if (g_cancelled) {
            cleanup();
            return 0;
        }

        if (get_caps(g_conn, &g_initial_caps) != 0) {
            cleanup();
            return 4;
        }
        g_has_initial = true;

        set_caps(g_conn, false);
        sleep_ms(120);

        char buf[256];
        strncpy(buf, spec, sizeof(buf) - 1);
        buf[sizeof(buf) - 1] = '\0';

        char *token = strtok(buf, ",");
        int group_idx = 0;
        while (token != NULL && !g_cancelled) {
            int count = atoi(token);
            if (group_idx > 0) {
                sleep_ms(450);
            }
            for (int i = 0; i < count && !g_cancelled; i++) {
                set_caps(g_conn, true);
                sleep_ms(on_ms);
                set_caps(g_conn, false);
                sleep_ms(off_ms);
            }
            group_idx++;
            token = strtok(NULL, ",");
        }

        sleep_ms(200);
        cleanup();
        return 0;
    }

    cleanup();
    fprintf(stderr, "invalid command\n");
    return 1;
}
