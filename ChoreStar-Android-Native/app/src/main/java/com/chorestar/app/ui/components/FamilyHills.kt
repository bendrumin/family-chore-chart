package com.chorestar.app.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import com.chorestar.app.R

/** Draw over the active gradient without changing the header's measured size. */
@Composable
fun BoxScope.FamilyHills() {
    Box(Modifier.matchParentSize(), contentAlignment = Alignment.BottomCenter) {
        Image(
            painter = painterResource(R.drawable.family_hills),
            contentDescription = null,
            contentScale = ContentScale.FillBounds,
            modifier = Modifier.fillMaxWidth().fillMaxHeight(0.5f),
        )
    }
}
