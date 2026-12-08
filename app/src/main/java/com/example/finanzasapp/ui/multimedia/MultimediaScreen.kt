package com.example.finanzasapp.ui.multimedia

import android.net.Uri
import android.widget.VideoView
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.VideoLibrary
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.example.finanzasapp.R
import com.example.finanzasapp.ui.theme.EmeraldAccent
import com.example.finanzasapp.ui.theme.InkMuted
import com.example.finanzasapp.ui.theme.RyokuCardBorder
import com.example.finanzasapp.ui.theme.RyokuSurface

data class MediaImageItem(
    val title: String,
    val resId: Int,
    val format: String,
    val resolution: String,
    val description: String
)

enum class PlaybackState(val label: String) {
    STOPPED("Detenido"),
    PLAYING("Reproduciendo"),
    PAUSED("Pausado")
}

@Composable
fun MultimediaScreen() {
    val context = LocalContext.current
    val scrollState = rememberScrollState()

    val sampleImages = remember {
        listOf(
            MediaImageItem(
                title = "Gráfico de Ahorro",
                resId = R.drawable.sample_ahorro,
                format = "PNG (.png)",
                resolution = "800 x 450 px",
                description = "Infografía sin pérdida para metas de ahorro."
            ),
            MediaImageItem(
                title = "Presupuesto Mensual",
                resId = R.drawable.sample_presupuesto,
                format = "JPEG (.jpg)",
                resolution = "1024 x 576 px",
                description = "Imagen comprimida de distribución de gastos."
            ),
            MediaImageItem(
                title = "Resumen Anual",
                resId = R.drawable.sample_resumen,
                format = "WebP (.webp)",
                resolution = "800 x 450 px",
                description = "Formato moderno de alta eficiencia en Android."
            )
        )
    }

    var selectedImageIndex by remember { mutableIntStateOf(0) }
    val selectedImage = sampleImages[selectedImageIndex]

    var playbackState by remember { mutableStateOf(PlaybackState.STOPPED) }
    var videoViewRef by remember { mutableStateOf<VideoView?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(scrollState)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        Text(
            text = "Centro Multimedia",
            fontSize = 24.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Text(
            text = "Visualización de imágenes y reproducción de video educativo.",
            fontSize = 14.sp,
            color = InkMuted
        )

        // Sección de Imágenes
        Card(
            colors = CardDefaults.cardColors(containerColor = RyokuSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, RyokuCardBorder, RoundedCornerShape(16.dp))
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Filled.Image,
                        contentDescription = null,
                        tint = EmeraldAccent
                    )
                    Text(
                        text = "Galería de Imágenes",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color.White
                    )
                }

                // Selector de imágenes
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    sampleImages.forEachIndexed { index, item ->
                        val isSelected = index == selectedImageIndex
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (isSelected) EmeraldAccent.copy(alpha = 0.2f)
                                    else MaterialTheme.colorScheme.background
                                )
                                .border(
                                    width = 1.dp,
                                    color = if (isSelected) EmeraldAccent else RyokuCardBorder,
                                    shape = RoundedCornerShape(10.dp)
                                )
                                .clickable { selectedImageIndex = index }
                                .padding(vertical = 8.dp, horizontal = 6.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = item.format.substringBefore(" "),
                                fontSize = 12.sp,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                                color = if (isSelected) EmeraldAccent else InkMuted
                            )
                        }
                    }
                }

                // Visor de imagen
                Image(
                    painter = painterResource(id = selectedImage.resId),
                    contentDescription = selectedImage.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(200.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .border(1.dp, RyokuCardBorder, RoundedCornerShape(12.dp))
                )

                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = selectedImage.title,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Text(
                        text = "Formato: ${selectedImage.format} • Resolución: ${selectedImage.resolution}",
                        fontSize = 12.sp,
                        color = EmeraldAccent
                    )
                    Text(
                        text = selectedImage.description,
                        fontSize = 13.sp,
                        color = InkMuted
                    )
                }
            }
        }

        // Sección de Video
        Card(
            colors = CardDefaults.cardColors(containerColor = RyokuSurface),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, RyokuCardBorder, RoundedCornerShape(16.dp))
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Filled.VideoLibrary,
                            contentDescription = null,
                            tint = EmeraldAccent
                        )
                        Text(
                            text = "Reproductor de Video",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = Color.White
                        )
                    }
                    Text(
                        text = playbackState.label,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium,
                        color = EmeraldAccent
                    )
                }

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(210.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.Black)
                        .border(1.dp, RyokuCardBorder, RoundedCornerShape(12.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    AndroidView(
                        factory = { ctx ->
                            VideoView(ctx).apply {
                                val videoUri = Uri.parse("android.resource://${ctx.packageName}/${R.raw.sample_video}")
                                setVideoURI(videoUri)
                                setOnPreparedListener { mp ->
                                    mp.isLooping = false
                                }
                                setOnCompletionListener {
                                    playbackState = PlaybackState.STOPPED
                                }
                                videoViewRef = this
                            }
                        },
                        modifier = Modifier.fillMaxSize()
                    )
                }

                Text(
                    text = "Archivo: sample_video.mp4 • Contenedor MP4 (H.264 / 640x360)",
                    fontSize = 12.sp,
                    color = InkMuted
                )

                // Controles básicos: Iniciar, Pausar, Detener
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Button(
                        onClick = {
                            videoViewRef?.let { vv ->
                                if (!vv.isPlaying) {
                                    vv.start()
                                    playbackState = PlaybackState.PLAYING
                                }
                            }
                        },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = EmeraldAccent,
                            contentColor = Color.Black
                        ),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.PlayArrow, contentDescription = "Iniciar")
                        Spacer(Modifier.width(4.dp))
                        Text("Iniciar", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    }

                    OutlinedButton(
                        onClick = {
                            videoViewRef?.let { vv ->
                                if (vv.isPlaying) {
                                    vv.pause()
                                    playbackState = PlaybackState.PAUSED
                                }
                            }
                        },
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.Pause, contentDescription = "Pausar")
                        Spacer(Modifier.width(4.dp))
                        Text("Pausar", fontSize = 13.sp)
                    }

                    OutlinedButton(
                        onClick = {
                            videoViewRef?.let { vv ->
                                if (vv.isPlaying) {
                                    vv.pause()
                                }
                                vv.seekTo(0)
                                playbackState = PlaybackState.STOPPED
                            }
                        },
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFFF6B6B)),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Filled.Stop, contentDescription = "Detener")
                        Spacer(Modifier.width(4.dp))
                        Text("Detener", fontSize = 13.sp)
                    }
                }
            }
        }
    }
}
