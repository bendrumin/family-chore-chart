package com.chorestar.app.ui.home

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.chorestar.app.ChoreStarApp
import com.chorestar.app.R
import com.chorestar.app.data.YearReview
import com.chorestar.app.ui.theme.LocalActiveTheme

/** Home's "Your 2026 on ChoreStar" card, Dec 15 to Jan 31, for families with a recap. */
@Composable
fun YearReviewCard(isKidSession: Boolean) {
    val context = LocalContext.current
    val app = context.applicationContext as ChoreStarApp
    var link by remember { mutableStateOf<YearReview.Link?>(null) }
    var dismissed by remember { mutableIntStateOf(app.prefs.yearReviewDismissed) }

    LaunchedEffect(isKidSession) {
        if (isKidSession) return@LaunchedEffect
        link = runCatching { app.repository.yearReview.link() }.getOrNull()
    }
    // The family's theme, like Home's hero (AA-safe under white text).
    val active = LocalActiveTheme.current
    val shown = YearReview.show(link, dismissed) ?: return
    if (isKidSession) return
    val year = shown.year.toString()
    val summary = if (shown.totals.routinesDone > 0)
        stringResource(R.string.year_review_body_routines, shown.totals.choresDone, shown.totals.routinesDone)
    else stringResource(R.string.year_review_body, shown.totals.choresDone)

    Column(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(Brush.linearGradient(active.gradient))
            .padding(start = 20.dp, top = 12.dp, end = 8.dp, bottom = 20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f).padding(top = 8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(stringResource(R.string.year_review_title, year), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = Color.White)
                Text(summary, style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.92f))
            }
            IconButton(onClick = {
                app.prefs.yearReviewDismissed = shown.year
                dismissed = shown.year
            }) {
                Icon(Icons.Filled.Close, contentDescription = stringResource(R.string.year_review_hide, year), tint = Color.White.copy(alpha = 0.85f), modifier = Modifier.size(20.dp))
            }
        }
        Button(
            onClick = { runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(shown.url))) } },
            colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = active.fill),
            modifier = Modifier.heightIn(min = 48.dp),
        ) { Text(stringResource(R.string.year_review_open), fontWeight = FontWeight.Bold) }
    }
}

/**
 * Settings' way back to the recap, so hiding the Home card never loses it.
 * Shows only while the recap is in season and the family has one.
 */
@Composable
fun YearReviewSettingsCard() {
    val context = LocalContext.current
    val app = context.applicationContext as ChoreStarApp
    var link by remember { mutableStateOf<YearReview.Link?>(null) }
    var dismissed by remember { mutableIntStateOf(app.prefs.yearReviewDismissed) }
    LaunchedEffect(Unit) { link = runCatching { app.repository.yearReview.link() }.getOrNull() }
    // Ignore the Home dismissal here: this row is how the recap comes back.
    val shown = YearReview.show(link, 0) ?: return
    val year = shown.year.toString()
    com.chorestar.app.ui.settings.SettingsCard(stringResource(R.string.year_review_title, year)) {
        com.chorestar.app.ui.settings.NavRow(stringResource(R.string.year_review_open), null) {
            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(shown.url))) }
        }
        if (dismissed == shown.year) {
            com.chorestar.app.ui.settings.NavRow(stringResource(R.string.year_review_show_card), null) {
                app.prefs.yearReviewDismissed = 0
                dismissed = 0
            }
        }
    }
}
