/* Verdant Isles Studio — private network namespace only; no host socket exposed. */
#include <gtk/gtk.h>
#include <webkit/webkit.h>
#include <libsoup/soup.h>
#include <string.h>
#define APP_ID "com.squishycastle.SquishyCastle"
#define PORT 32671
#define HOME "http://127.0.0.1:32671/"
#define DATA "/app/share/squishy-castle/"
static GtkApplication *game;
static GtkWindow *window;
static SoupServer *server;
static gboolean smoke;
static int status, stage;
static const char *mime(const char *f) {
    const char *ext = strrchr(f,'.');
    if (!ext) return NULL;
    const char *types[][2] = {
      {".html","text/html; charset=utf-8"},{".js","application/javascript"},
      {".css","text/css"},{".json","application/json"},{".webmanifest","application/manifest+json"},
      {".webp","image/webp"},{".svg","image/svg+xml"},{".png","image/png"},{".jpg","image/jpeg"},
      {".mp3","audio/mpeg"},{".ogg","audio/ogg"},{".wav","audio/wav"},{".woff2","font/woff2"},
      {".webm","video/webm"},{".mp4","video/mp4"},{".ico","image/x-icon"}
    };
    for (gsize i=0;i<G_N_ELEMENTS(types);i++) if (!strcmp(types[i][0],ext)) return types[i][1];
    return NULL;
}
static void assets(SoupServer *s, SoupServerMessage *m, const char *path, GHashTable *query, gpointer data) {
    const char *method = soup_server_message_get_method(m);
    if (strcmp(method,"GET") && strcmp(method,"HEAD")) {soup_server_message_set_status(m,405,NULL);return;}
    if (!path || *path!='/' || strstr(path,"..") || strchr(path,'\\') || strstr(path,"//")) {
        soup_server_message_set_status(m,403,NULL);return;
    }
    g_autofree char *file=g_strconcat(DATA,path+1,g_str_has_suffix(path,"/")?"index.html":"",NULL);
    const char *type=mime(file);
    char *contents=NULL;
    gsize len=0;
    if (!type || !g_file_get_contents(file,&contents,&len,NULL)) {
        soup_server_message_set_status(m,404,NULL);return;
    }
    SoupMessageHeaders *h=soup_server_message_get_response_headers(m);
    soup_message_headers_append(h,"Content-Security-Policy","default-src 'self' blob: data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'");
    soup_message_headers_append(h,"X-Content-Type-Options","nosniff");
    soup_message_headers_append(h,"Cache-Control","no-store");
    soup_server_message_set_status(m,200,NULL);
    soup_server_message_set_response(m,type,SOUP_MEMORY_TAKE,contents,len);
}
static gboolean policy(WebKitWebView *v, WebKitPolicyDecision *d, WebKitPolicyDecisionType t, gpointer unused) {
    if (t==WEBKIT_POLICY_DECISION_TYPE_RESPONSE) return FALSE;
    WebKitNavigationAction *act=webkit_navigation_policy_decision_get_navigation_action(WEBKIT_NAVIGATION_POLICY_DECISION(d));
    const char *uri=webkit_uri_request_get_uri(webkit_navigation_action_get_request(act));
    if(t==WEBKIT_POLICY_DECISION_TYPE_NAVIGATION_ACTION && uri && g_str_has_prefix(uri,HOME)) return FALSE;
    webkit_policy_decision_ignore(d);
    if (uri && !strcmp(uri,"squishy-exit://parent/")) g_application_quit(G_APPLICATION(game));
    return TRUE;
}
static gboolean permission(WebKitWebView *w,WebKitPermissionRequest *req,gpointer user) {
    webkit_permission_request_deny(req);return TRUE;
}
static gboolean key(GtkEventControllerKey *c,guint keyval,guint code,GdkModifierType state,gpointer data){
    if(keyval==GDK_KEY_F11) {
        if (gtk_window_is_fullscreen(window)) gtk_window_unfullscreen(window);
        else gtk_window_fullscreen(window);
        return TRUE;
    }
    if(keyval==GDK_KEY_Escape && gtk_window_is_fullscreen(window)) gtk_window_unfullscreen(window);
    return FALSE;
}
static gboolean menu(WebKitWebView *v,WebKitContextMenu *m,WebKitHitTestResult *h,gpointer user){return TRUE;}
/* This diagnostic never uses other profiles. CI runs on a clean ephemeral runner. */
static const char *steps[] = {
  "(()=>{if(document.documentElement.dataset.gameReady!=='true')return false;document.querySelector('[data-skip]')?.click();return window.squishyDesktop===true && !!document.querySelector('#start') && !!document.querySelector('#room')})()",
  "(()=>{let e=document.querySelector('#room');if(!e||e.disabled)return false;e.click();return true})()",
  "location.pathname.includes('/playroom/') && !!document.querySelector('squishy-playroom')?.shadowRoot?.querySelector('button')",
  "(()=>{location.assign('/?desktop=1');return true})()",
  "(()=>{if(document.documentElement.dataset.gameReady!=='true')return false;document.querySelector('[data-skip]')?.click();return !!document.querySelector('#start')})()",
  "(()=>{let e=document.querySelector('#start');if(!e||e.disabled)return false;e.click();return true})()",
  "location.pathname.includes('/play/') && ['go','library','hold'].every(id=>document.getElementById(id)) && Array.from(document.images).every(i=>!i.currentSrc||!i.complete||i.naturalWidth>0)",
  "(()=>{let e=document.getElementById('go');if(!e||e.disabled||!e.onclick||!document.getElementById('hold')?.onclick)return false;e.click();return JSON.parse(localStorage.getItem('squishy-castle-garden-v1'))?.board?.length===9})()",
  "(()=>{document.getElementById('hold').click();return location.pathname.includes('/play/')&&!document.getElementById('overlay').hidden})()",
  "(()=>{if(!window.qaAfterPause)window.qaAfterPause=Date.now();return Date.now()-window.qaAfterPause>2500})()"
};
/* The upgrade check runs only in the disposable CI user. The previous version
 * has opened a wave on that account. A return from Garden must preserve it. */
#define ROOM(js) "(()=>{const root=document.querySelector('squishy-playroom')?.shadowRoot;if(!root)return false;" \
    "const q=s=>root.querySelector(s), visible=e=>!!e?.getClientRects().length;" \
    "const plot=q('[data-plot][data-id=\"0\"]'), campaign=localStorage.getItem('squishy-castle-garden-v1'), saved=JSON.parse(localStorage.getItem('squishy-castle-playroom-garden-v1'));" js "})()"
static const char *garden_steps[] = {
  ROOM("if(!visible(q('.garden-enter')))return false;sessionStorage.setItem('qa-original',campaign);console.log('Garden QA: campaign cells',JSON.parse(campaign)?.board?.length,'slots',saved?.slots?.length);return true;"),
  ROOM("if(JSON.parse(campaign)?.board?.length!==9)return false;q('.garden-enter').click();return true;"),
#ifdef UPGRADE_SEED
  ROOM("const tile=q('[data-pick=\"0\"]'),spot=q('[data-plot=\"0\"]');if(!visible(q('.garden'))||!visible(tile)||!visible(spot))return false;tile.click();spot.click();return true;"),
#else
  ROOM("if(!visible(q('.garden'))||saved?.version!==1||!saved.slots?.includes(0)||!visible(plot)||plot.dataset.id!=='0')return false;plot.click();return true;"),
#endif
  ROOM("if(!visible(plot)||!saved?.slots?.includes(0))return false;const sound=q('.garden-sound'),before=sound.getAttribute('aria-label');sound.click();const changed=sound.getAttribute('aria-label')!==before;q('.pearls').click();plot.click();sound.click();return changed&&sound.getAttribute('aria-label')===before&&!!plot.querySelector('.garden-snack');"),
  ROOM("if(!visible(q('.garden-back'))||campaign!==sessionStorage.getItem('qa-original'))return false;q('.garden-back').click();return true;"),
  ROOM("if(!visible(q('.garden-enter'))||visible(q('.garden')))return false;const sound=q('.sound'),before=sound.getAttribute('aria-label');sound.click();const off=sound.getAttribute('aria-label')!==before;sound.click();return off&&sound.getAttribute('aria-label')===before;"),
  ROOM("if(!saved?.slots?.includes(0))return false;location.reload();return true;"),
  ROOM("if(!visible(q('.garden-enter'))||!saved?.slots?.includes(0))return false;q('.garden-enter').click();return true;"),
  ROOM("if(!visible(plot)||plot.dataset.id!=='0'||campaign!==sessionStorage.getItem('qa-original'))return false;q('.garden-back').click();return true;")
};
static int garden_stage;
static gboolean test_tick(gpointer);
static void tested(GObject *o,GAsyncResult *res,gpointer user){
    g_autoptr(GError) err=NULL;
    JSCValue *val=webkit_web_view_evaluate_javascript_finish(WEBKIT_WEB_VIEW(o),res,&err);
    if (val && jsc_value_is_boolean(val) && jsc_value_to_boolean(val)) {
        if (stage==3 && g_getenv("SQUISHY_UPGRADE_CHECK") && garden_stage<(int)G_N_ELEMENTS(garden_steps)) {
            g_print("Garden stage %d OK\n",++garden_stage);
            if (garden_stage==(int)G_N_ELEMENTS(garden_steps)) g_print("SQUISHY_GARDEN_UPGRADE_PASS\n");
        } else g_print("Smoke stage %d OK\n",++stage);
    }
    if(err)g_printerr("Test script error: %s\n",err->message);
    if(val)g_object_unref(val);
    if(stage==(int)G_N_ELEMENTS(steps)){
        g_print("SQUISHY_LINUX_SMOKE_PASS\n");status=0;g_application_quit(G_APPLICATION(game));return;
    }
    g_timeout_add(500,test_tick,o);
}
static gboolean test_tick(gpointer v){
    const char *step = (stage==3 && g_getenv("SQUISHY_UPGRADE_CHECK") && garden_stage<(int)G_N_ELEMENTS(garden_steps))
        ? garden_steps[garden_stage] : steps[stage];
    webkit_web_view_evaluate_javascript(v,step,-1,NULL,NULL,NULL,tested,NULL);
    return G_SOURCE_REMOVE;
}
static gboolean timed_out(gpointer data){
    g_printerr("Smoke timed out at step %d, Garden %d\n",stage+1,garden_stage);g_application_quit(G_APPLICATION(game));return G_SOURCE_REMOVE;
}
static void activate(GtkApplication *app,gpointer data) {
    if (window){gtk_window_present(window);return;}
    g_autoptr(GError) error=NULL;
    server=soup_server_new(NULL,NULL);
    soup_server_add_handler(server,NULL,assets,NULL,NULL);
    if(!soup_server_listen_local(server,PORT,SOUP_SERVER_LISTEN_IPV4_ONLY,&error)){
        g_printerr("Offline host unavailable: %s\n",error->message);
        status=1;g_application_quit(G_APPLICATION(app));return;
    }
    window=GTK_WINDOW(gtk_application_window_new(app));
    gtk_window_set_title(window,"Squishy Castle");
    gtk_window_set_icon_name(window,APP_ID);
    gtk_window_set_default_size(window,1152,720);
    GtkEventController *keys=gtk_event_controller_key_new();
    gtk_event_controller_set_propagation_phase(keys,GTK_PHASE_CAPTURE);
    g_signal_connect(keys,"key-pressed",G_CALLBACK(key),NULL);
    gtk_widget_add_controller(GTK_WIDGET(window),keys);
    WebKitWebView *v=WEBKIT_WEB_VIEW(webkit_web_view_new());
    WebKitSettings *settings=webkit_web_view_get_settings(v);
    webkit_settings_set_enable_developer_extras(settings,FALSE);
    webkit_settings_set_enable_fullscreen(settings,FALSE);
    webkit_settings_set_media_playback_requires_user_gesture(settings,FALSE);
    if(smoke) webkit_settings_set_enable_write_console_messages_to_stdout(settings,TRUE);
    WebKitUserScript *script=webkit_user_script_new("window.squishyDesktop=true;window.squishyExit=()=>location.assign('squishy-exit://parent/');",
        WEBKIT_USER_CONTENT_INJECT_TOP_FRAME,WEBKIT_USER_SCRIPT_INJECT_AT_DOCUMENT_START,NULL,NULL);
    webkit_user_content_manager_add_script(webkit_web_view_get_user_content_manager(v),script);
    webkit_user_script_unref(script);
    g_signal_connect(v,"decide-policy",G_CALLBACK(policy),NULL);
    g_signal_connect(v,"permission-request",G_CALLBACK(permission),NULL);
    g_signal_connect(v,"context-menu",G_CALLBACK(menu),NULL);
    gtk_window_set_child(window,GTK_WIDGET(v));
    gtk_window_fullscreen(window);
    gtk_window_present(window);
    webkit_web_view_load_uri(v,HOME "index.html?desktop=1");
    if(smoke){status=2;g_timeout_add(850,test_tick,v);g_timeout_add_seconds(70,timed_out,NULL);}
}
int main(int argc,char **argv){
    smoke=argc==2 && !strcmp(argv[1],"--smoke-test");
    if(smoke){argc=1;argv[1]=NULL;}
    game=gtk_application_new(APP_ID,G_APPLICATION_DEFAULT_FLAGS);
    g_signal_connect(game,"activate",G_CALLBACK(activate),NULL);
    int result=g_application_run(G_APPLICATION(game),argc,argv);
    g_clear_object(&server);g_object_unref(game);
    return result?result:status;
}
