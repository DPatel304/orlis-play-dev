package com.orlisplay.tv

import android.os.Bundle
import android.view.KeyEvent
import android.view.WindowManager
import android.webkit.WebView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

/* Full screen, never asleep, and the remote's Back is the game's Escape (toolbox/remote.js): it never leaves the app. */
class MainActivity : TauriActivity() {
  override val handleBackNavigation = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    WindowCompat.setDecorFitsSystemWindows(window, false)
  }

  /* the remote's buttons go to the page from the start, with nothing touched */
  override fun onWebViewCreate(webView: WebView) {
    webView.isFocusableInTouchMode = true
    webView.requestFocus()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) WindowInsetsControllerCompat(window, window.decorView).run {
      systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      hide(WindowInsetsCompat.Type.systemBars())
    }
  }

  override fun dispatchKeyEvent(e: KeyEvent): Boolean = super.dispatchKeyEvent(
    if (e.keyCode != KeyEvent.KEYCODE_BACK) e
    else KeyEvent(e.downTime, e.eventTime, e.action, KeyEvent.KEYCODE_ESCAPE, e.repeatCount, e.metaState))
}
