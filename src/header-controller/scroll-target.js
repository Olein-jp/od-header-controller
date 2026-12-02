function hashTarget() {
	const fragment = window.location.hash.slice( 1 );
	if ( ! fragment ) {
		return null;
	}

	let id = fragment;
	try {
		id = decodeURIComponent( fragment );
	} catch {
		// ブラウザーが扱える未エンコードの ID も検索する。
	}
	return (
		document.getElementById( id ) ??
		Array.from( document.getElementsByName( id ) ).find(
			( element ) => element.tagName === 'A'
		)
	);
}

export function watchScrollTargets( headers, headerSelector ) {
	let target = hashTarget();
	const restoringHistory =
		window.performance.getEntriesByType( 'navigation' )[ 0 ]?.type ===
		'back_forward';
	let allowAboveViewport = ! restoringHistory;
	let frame;

	function schedule( remaining = 2 ) {
		window.cancelAnimationFrame( frame );
		frame = window.requestAnimationFrame( () => {
			if ( ! target?.isConnected || target.closest( headerSelector ) ) {
				return;
			}

			const { top, left, right } = target.getBoundingClientRect();
			if ( top >= window.innerHeight ) {
				return;
			}

			let edge = 0;
			for ( const header of headers ) {
				const rect = header.getBoundingClientRect();
				if (
					rect.height &&
					rect.bottom < window.innerHeight &&
					rect.left <= right &&
					rect.right >= left
				) {
					edge = Math.max( edge, rect.bottom );
				}
			}

			// 新しい移動直後は、ブラウザーが上端に一部を切り詰めた対象も補正する。
			// 履歴復元や大きく画面外にある対象では、スクロール位置を維持する。
			const minimumTop = allowAboveViewport ? -edge : -1;
			const before = window.scrollY;
			if ( top >= minimumTop && edge - top > 1 && before > 0 ) {
				allowAboveViewport = false;
				window.scrollBy( {
					top: -Math.ceil( edge - top ),
					behavior: 'instant',
				} );
				// モバイルの管理バーが補正によって再び見える場合を扱う。
				if ( remaining && window.scrollY !== before ) {
					schedule( remaining - 1 );
				}
			}
		} );
	}

	function followHash() {
		target = hashTarget();
		allowAboveViewport = true;
		schedule();
	}

	window.addEventListener( 'hashchange', followHash );
	window.addEventListener( 'pageshow', ( event ) => {
		target = hashTarget();
		allowAboveViewport = ! event.persisted && ! restoringHistory;
		schedule();
	} );
	document.addEventListener( 'focusin', ( event ) => {
		target = event.target;
		allowAboveViewport = true;
		schedule();
	} );
	document.addEventListener( 'click', ( event ) => {
		const link = event.target.closest?.( 'a[href]' );
		if (
			link &&
			window.location.hash &&
			link.href === window.location.href
		) {
			followHash();
		}
	} );

	return () => schedule();
}
