package app.torsher.androidtv

import android.net.Uri
import androidx.media3.common.Format
import androidx.media3.common.util.TimestampAdjuster
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.analytics.PlayerId
import androidx.media3.exoplayer.hls.DefaultHlsExtractorFactory
import androidx.media3.exoplayer.hls.HlsExtractorFactory
import androidx.media3.exoplayer.hls.HlsMediaChunkExtractor
import androidx.media3.extractor.ExtractorInput
import java.util.concurrent.atomic.AtomicReference

/** У загрузки один rendition с MPEG-TS. После сброса буфера Media3 передаёт новый adjuster. */
@UnstableApi
internal class NativeHlsClock(
    private val delegate: HlsExtractorFactory = DefaultHlsExtractorFactory(),
) : HlsExtractorFactory by delegate {
    private val adjuster = AtomicReference<TimestampAdjuster?>()

    fun offsetSeconds(): Double? = adjuster.get()
        ?.takeIf { it.isInitialized }
        ?.timestampOffsetUs
        ?.div(1_000_000.0)

    override fun createExtractor(
        uri: Uri,
        format: Format,
        muxedCaptionFormats: MutableList<Format>?,
        timestampAdjuster: TimestampAdjuster,
        responseHeaders: MutableMap<String, MutableList<String>>,
        sniffingExtractorInput: ExtractorInput,
        playerId: PlayerId,
    ): HlsMediaChunkExtractor {
        adjuster.set(timestampAdjuster)
        return delegate.createExtractor(
            uri, format, muxedCaptionFormats, timestampAdjuster, responseHeaders, sniffingExtractorInput, playerId,
        )
    }
}
